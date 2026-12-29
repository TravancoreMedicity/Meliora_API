
const { pool } = require("../../config/database");

// ======================================================
// DATABASE HELPERS
// ======================================================

const executeQuery = (connection, sql, params = []) => {
    return new Promise((resolve, reject) => {
        connection.query(sql, params, (error, result) => {
            if (error) return reject(error);
            resolve(result);
        });
    });
};

const getConnection = () => {
    return new Promise((resolve, reject) => {
        pool.getConnection((error, connection) => {
            if (error) return reject(error);
            resolve(connection);
        });
    });
};

const transaction = async (callback) => {
    const connection = await getConnection();

    try {
        await executeQuery(connection, "START TRANSACTION");

        const result = await callback(connection);

        await executeQuery(connection, "COMMIT");

        return result;
    } catch (error) {
        try {
            await executeQuery(connection, "ROLLBACK");
        } catch (rollbackError) {
            console.error("Transaction rollback failed:", rollbackError);
        }

        throw error;
    } finally {
        connection.release();
    }
};

// ======================================================
// ERROR HELPER
// ======================================================

const createError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// ======================================================
// ASSESSMENT CONFIGURATION
// ======================================================

const assessmentConfig = {
    GENERAL: {
        table: "diet_general_assessment",
        fields: [
            "height",
            "weight",
            "ibw",
            "bmi",
            "diagnosis",
            "nutritional_status",
            "weight_change_6_months",
            "weight_change_2_weeks",
            "dietary_intake",
            "functional_status",
            "other_medical_history",
            "food_allergy",
            "food_allergy_details",
            "appetite",
            "food_habit",
            "route_of_feeding",
            "food_intake_problems",
            "specific_diet_management",
            "diet_management_level",
            "deficiency_disorders",
            "deficiency_details",
            "using_food_supplement",
            "supplement_name",
            "supplement_frequency",
            "current_diet",
            "diet_advice",
            "calories",
            "protein",
            "fat",
            "diet_education",
            "dietitian_remarks",
            "dietitian_name",
            "signature"
        ]
    },

    PEDIATRIC: {
        table: "diet_pediatric_assessment",
        fields: [
            "birth_weight",
            "weight",
            "height",
            "weight_below_percentile",
            "weight_above_percentile",
            "height_below_percentile",
            "height_above_percentile",
            "diagnosis",
            "nutritional_status",
            "premature",
            "premature_weeks",
            "child_appearance",
            "recent_weight_loss",
            "weight_loss_amount",
            "activity_level",
            "skipping_food",
            "food_allergy",
            "food_allergy_details",
            "specific_diet",
            "specific_diet_details",
            "feeding_route",
            "exclusive_breast_feeding",
            "breast_feeding_continued",
            "weaning_period",
            "recent_hospitalization",
            "diet_advice",
            "calories",
            "protein",
            "fat",
            "dietitian_remarks",
            "dietitian_name",
            "signature",
            "signature_time"
        ]
    },

    OBG: {
        table: "diet_obg_assessment",
        fields: [
            "height",
            "weight",
            "ibw",
            "bmi",
            "diagnosis",
            "nutritional_status",
            "other_medical_history",
            "obstetrical_conditions",
            "food_allergy",
            "food_allergy_details",
            "appetite",
            "food_habit",
            "feeding_route",
            "complications",
            "specific_diet_management",
            "diet_management_quality",
            "deficiency_disorder",
            "deficiency_details",
            "food_supplement",
            "supplement_name",
            "supplement_frequency",
            "current_diet",
            "diet_advice",
            "calories",
            "protein",
            "fat",
            "dietitian_remarks",
            "dietitian_name",
            "signature"
        ]
    },

    PATIENT_EDUCATION: {
        table: "diet_patient_education",
        fields: [
            "diagnosis",
            "procedure_surgery",
            "allergy",
            "language_preference",
            "other_language",
            "education_method",
            "education_reason",
            "education_topics",
            "diet_education",
            "education_material",
            "staff_name",
            "staff_designation",
            "staff_signature",
            "assessment_time",
            "time_period"
        ]
    }
};

// ======================================================
// COMMON HELPERS
// ======================================================

const validateId = (id, fieldName = "ID") => {
    if (!/^[1-9]\d*$/.test(String(id))) {
        throw createError(`Invalid ${fieldName}`);
    }

    const value = Number(id);

    if (!Number.isSafeInteger(value)) {
        throw createError(`Invalid ${fieldName}`);
    }

    return value;
};

const pickFields = (data, allowedFields) => {
    const result = {};

    allowedFields.forEach((field) => {
        if (Object.prototype.hasOwnProperty.call(data, field)) {
            result[field] = data[field];
        }
    });

    return result;
};

// Convert arrays to JSON strings before passing values to mysql.
// This prevents mysql from expanding nested arrays into SQL parameters.

const normalizeValue = (value) => {
    if (value === undefined || value === null) {
        return null;
    }

    if (Array.isArray(value)) {
        return JSON.stringify(value);
    }

    if (typeof value === "object" && !(value instanceof Date)) {
        return JSON.stringify(value);
    }

    return value;
};

// ======================================================
// GENERIC INSERT HELPER
// ======================================================

const insertRecord = async (connection, table, data) => {
    if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data) ||
        !Object.keys(data).length
    ) {
        throw createError(`Invalid insert data for table: ${table}`);
    }

    const columns = Object.keys(data);

    const values = columns.map((column) => {
        return normalizeValue(data[column]);
    });

    const sql = `
        INSERT INTO \`${table}\`
        (${columns.map((column) => `\`${column}\``).join(", ")})
        VALUES (${columns.map(() => "?").join(", ")})
    `;

    const result = await executeQuery(connection, sql, values);

    return result.insertId;
};

// ======================================================
// GENERIC UPDATE HELPER
// ======================================================

const updateRecord = async (
    connection,
    table,
    data,
    whereField,
    whereValue
) => {
    const fields = Object.keys(data || {});

    if (!fields.length) {
        return null;
    }

    const setClause = fields
        .map((field) => `\`${field}\` = ?`)
        .join(", ");

    const values = fields.map((field) => {
        return normalizeValue(data[field]);
    });

    const sql = `
        UPDATE \`${table}\`
        SET ${setClause}
        WHERE \`${whereField}\` = ?
    `;

    return executeQuery(connection, sql, [
        ...values,
        whereValue
    ]);
};

// ======================================================
// PATIENT EDUCATION RECIPIENTS
// ======================================================

const saveRecipients = async (
    connection,
    educationId,
    recipients
) => {
    if (!Array.isArray(recipients)) {
        throw createError("Recipients must be an array");
    }

    // Delete existing recipients before replacing them.

    await executeQuery(
        connection,
        `DELETE FROM diet_patient_education_recipients
         WHERE education_id = ?`,
        [educationId]
    );

    // Insert new recipients.

    for (const recipient of recipients) {
        if (
            !recipient ||
            typeof recipient.recipient_name !== "string" ||
            !recipient.recipient_name.trim()
        ) {
            throw createError("Recipient name is required");
        }

        await insertRecord(
            connection,
            "diet_patient_education_recipients",
            {
                education_id: educationId,
                recipient_name: recipient.recipient_name.trim(),
                relationship: recipient.relationship || null,
                signature: recipient.signature || null
            }
        );
    }
};

// ======================================================
// GET EDUCATION DETAILS WITH RECIPIENTS
// ======================================================

const getEducationDetails = async (
    connection,
    assessmentId
) => {
    const educationRows = await executeQuery(
        connection,
        `SELECT *
         FROM diet_patient_education
         WHERE assessment_id = ?`,
        [assessmentId]
    );

    if (!educationRows.length) {
        return {
            details: null,
            recipients: []
        };
    }

    const education = educationRows[0];

    // Use education.education_id, not assessmentId.

    const recipients = await executeQuery(
        connection,
        `SELECT
            recipient_id,
            education_id,
            recipient_name,
            relationship,
            signature,
            created_at
         FROM diet_patient_education_recipients
         WHERE education_id = ?
         ORDER BY recipient_id ASC`,
        [education.education_id]
    );

    return {
        details: education,
        recipients
    };
};

// ======================================================
// CREATE ASSESSMENT
// ======================================================

exports.createAssessment = async (data) => {
    if (!data || typeof data !== "object") {
        throw createError("Assessment data is required");
    }

    const {
        plan_id,
        assessment_type,
        assessment_date,
        dietitian_id,
        details,
        recipients = []
    } = data;

    const validPlanId = validateId(plan_id, "Plan ID");

    if (!assessment_date) {
        throw createError("Assessment date is required");
    }

    const config = assessmentConfig[assessment_type];

    if (!config) {
        throw createError("Invalid assessment type");
    }

    if (
        !details ||
        typeof details !== "object" ||
        Array.isArray(details)
    ) {
        throw createError("Assessment details are required");
    }

    if (
        assessment_type === "PATIENT_EDUCATION" &&
        !Array.isArray(recipients)
    ) {
        throw createError("Recipients must be an array");
    }

    const detailData = pickFields(details, config.fields);

    return transaction(async (connection) => {

        // 1. Check diet plan.

        const plan = await executeQuery(
            connection,
            `SELECT plan_id
             FROM patient_diet_plan
             WHERE plan_id = ?`,
            [validPlanId]
        );

        if (!plan.length) {
            throw createError("Diet plan not found", 404);
        }

        // 2. Insert master assessment.

        const assessmentId = await insertRecord(
            connection,
            "diet_assessment_master",
            {
                plan_id: validPlanId,
                assessment_type,
                assessment_date,
                dietitian_id: dietitian_id || null
            }
        );

        let educationId = null;

        // 3. Insert corresponding details.

        if (assessment_type === "PATIENT_EDUCATION") {

            educationId = await insertRecord(
                connection,
                "diet_patient_education",
                {
                    assessment_id: assessmentId,
                    ...detailData
                }
            );

            // 4. Insert recipients.

            if (recipients.length) {
                await saveRecipients(
                    connection,
                    educationId,
                    recipients
                );
            }

        } else {

            await insertRecord(
                connection,
                config.table,
                {
                    assessment_id: assessmentId,
                    ...detailData
                }
            );
        }

        return {
            assessment_id: assessmentId,
            education_id: educationId,
            plan_id: validPlanId,
            assessment_type
        };
    });
};

// ======================================================
// GET ALL ASSESSMENTS BY PLAN
// ======================================================

exports.getAssessmentsByPlan = async (planId) => {
    const validPlanId = validateId(planId, "Plan ID");

    const assessments = await executeQuery(
        pool,
        `SELECT *
         FROM diet_assessment_master
         WHERE plan_id = ?
         ORDER BY assessment_date DESC, assessment_id DESC`,
        [validPlanId]
    );

    const results = [];

    for (const assessment of assessments) {
        let details = null;
        let recipients = [];

        if (assessment.assessment_type === "PATIENT_EDUCATION") {

            const educationData = await getEducationDetails(
                pool,
                assessment.assessment_id
            );

            details = educationData.details;
            recipients = educationData.recipients;

        } else {

            const config = assessmentConfig[assessment.assessment_type];

            if (!config) {
                throw createError(
                    `Invalid assessment type: ${assessment.assessment_type}`
                );
            }

            const rows = await executeQuery(
                pool,
                `SELECT *
                 FROM \`${config.table}\`
                 WHERE assessment_id = ?`,
                [assessment.assessment_id]
            );

            details = rows[0] || null;
        }

        results.push({
            ...assessment,
            details,
            recipients
        });
    }

    return results;
};

// ======================================================
// GET SINGLE ASSESSMENT
// ======================================================

exports.getAssessmentById = async (assessmentId) => {
    const validId = validateId(assessmentId, "Assessment ID");

    const rows = await executeQuery(
        pool,
        `SELECT *
         FROM diet_assessment_master
         WHERE assessment_id = ?`,
        [validId]
    );

    if (!rows.length) {
        throw createError("Assessment not found", 404);
    }

    const assessment = rows[0];

    let details = null;
    let recipients = [];

    if (assessment.assessment_type === "PATIENT_EDUCATION") {

        const educationData = await getEducationDetails(
            pool,
            validId
        );

        details = educationData.details;
        recipients = educationData.recipients;

    } else {

        const config = assessmentConfig[assessment.assessment_type];

        if (!config) {
            throw createError(
                `Invalid assessment type: ${assessment.assessment_type}`
            );
        }

        const detailRows = await executeQuery(
            pool,
            `SELECT *
             FROM \`${config.table}\`
             WHERE assessment_id = ?`,
            [validId]
        );

        details = detailRows[0] || null;
    }

    return {
        ...assessment,
        details,
        recipients
    };
};

// ======================================================
// UPDATE ASSESSMENT
// ======================================================

exports.updateAssessment = async (assessmentId, data) => {
    const validId = validateId(assessmentId, "Assessment ID");

    if (!data || typeof data !== "object") {
        throw createError("Update data is required");
    }

    return transaction(async (connection) => {

        // 1. Get master record.

        const rows = await executeQuery(
            connection,
            `SELECT *
             FROM diet_assessment_master
             WHERE assessment_id = ?
             FOR UPDATE`,
            [validId]
        );

        if (!rows.length) {
            throw createError("Assessment not found", 404);
        }

        const assessment = rows[0];

        const config = assessmentConfig[assessment.assessment_type];

        if (!config) {
            throw createError("Invalid assessment type");
        }

        // 2. Update master.

        const masterData = {};

        if (data.assessment_date !== undefined) {
            masterData.assessment_date = data.assessment_date;
        }

        if (data.dietitian_id !== undefined) {
            masterData.dietitian_id = data.dietitian_id;
        }

        await updateRecord(
            connection,
            "diet_assessment_master",
            masterData,
            "assessment_id",
            validId
        );

        // 3. Update assessment details.

        if (data.details !== undefined) {

            if (
                !data.details ||
                typeof data.details !== "object" ||
                Array.isArray(data.details)
            ) {
                throw createError("Invalid assessment details");
            }

            const detailData = pickFields(
                data.details,
                config.fields
            );

            if (assessment.assessment_type === "PATIENT_EDUCATION") {

                const educationRows = await executeQuery(
                    connection,
                    `SELECT education_id
                     FROM diet_patient_education
                     WHERE assessment_id = ?
                     FOR UPDATE`,
                    [validId]
                );

                if (educationRows.length) {

                    await updateRecord(
                        connection,
                        "diet_patient_education",
                        detailData,
                        "assessment_id",
                        validId
                    );

                } else {

                    await insertRecord(
                        connection,
                        "diet_patient_education",
                        {
                            assessment_id: validId,
                            ...detailData
                        }
                    );
                }

            } else {

                const existing = await executeQuery(
                    connection,
                    `SELECT assessment_id
                     FROM \`${config.table}\`
                     WHERE assessment_id = ?`,
                    [validId]
                );

                if (existing.length) {

                    await updateRecord(
                        connection,
                        config.table,
                        detailData,
                        "assessment_id",
                        validId
                    );

                } else {

                    await insertRecord(
                        connection,
                        config.table,
                        {
                            assessment_id: validId,
                            ...detailData
                        }
                    );
                }
            }
        }

        // 4. Update patient education recipients.

        if (
            assessment.assessment_type === "PATIENT_EDUCATION" &&
            data.recipients !== undefined
        ) {

            const educationRows = await executeQuery(
                connection,
                `SELECT education_id
                 FROM diet_patient_education
                 WHERE assessment_id = ?
                 FOR UPDATE`,
                [validId]
            );

            if (!educationRows.length) {
                throw createError(
                    "Patient education record not found",
                    404
                );
            }

            const educationId = educationRows[0].education_id;

            await saveRecipients(
                connection,
                educationId,
                data.recipients
            );
        }

        return {
            assessment_id: validId,
            message: "Assessment updated successfully"
        };
    });
};

// ======================================================
// DELETE ASSESSMENT
// ======================================================

exports.deleteAssessment = async (assessmentId) => {
    const validId = validateId(assessmentId, "Assessment ID");

    const result = await executeQuery(
        pool,
        `DELETE FROM diet_assessment_master
         WHERE assessment_id = ?`,
        [validId]
    );

    if (!result.affectedRows) {
        throw createError("Assessment not found", 404);
    }

    return {
        assessment_id: validId,
        message: "Assessment deleted successfully"
    };
};

// ======================================================
// DIET INTAKE CONFIGURATION
// ======================================================

const intakeFields = [
    "intake_date",
    "intake_time",
    "prescription",
    "actual_intake",
    "remarks"
];

// ======================================================
// CREATE DIET INTAKE
// ======================================================

exports.createIntake = async (data) => {
    if (!data || typeof data !== "object") {
        throw createError("Diet intake data is required");
    }

    const planId = validateId(data.plan_id, "Plan ID");

    if (!data.intake_date || !data.intake_time) {
        throw createError("Intake date and time are required");
    }

    const plan = await executeQuery(
        pool,
        `SELECT plan_id
         FROM patient_diet_plan
         WHERE plan_id = ?`,
        [planId]
    );

    if (!plan.length) {
        throw createError("Diet plan not found", 404);
    }

    const intakeData = pickFields(data, intakeFields);

    const intakeId = await insertRecord(
        pool,
        "diet_intake_records",
        {
            plan_id: planId,
            ...intakeData,
            created_by: data.created_by || null
        }
    );

    return {
        intake_id: intakeId,
        plan_id: planId,
        message: "Diet intake created successfully"
    };
};

// ======================================================
// GET DIET INTAKE BY PLAN
// ======================================================

exports.getIntakesByPlan = async (planId) => {
    const validPlanId = validateId(planId, "Plan ID");

    return executeQuery(
        pool,
        `SELECT *
         FROM diet_intake_records
         WHERE plan_id = ?
           AND is_active = 1
         ORDER BY intake_date DESC, intake_time DESC, intake_id DESC`,
        [validPlanId]
    );
};

// ======================================================
// UPDATE DIET INTAKE
// ======================================================

exports.updateIntake = async (intakeId, data) => {
    const validId = validateId(intakeId, "Intake ID");

    if (!data || typeof data !== "object") {
        throw createError("Diet intake update data is required");
    }

    const updateData = pickFields(data, intakeFields);

    if (data.updated_by !== undefined) {
        updateData.updated_by = data.updated_by;
    }

    if (!Object.keys(updateData).length) {
        throw createError("No intake data provided");
    }

    const fields = Object.keys(updateData);

    const result = await executeQuery(
        pool,
        `UPDATE diet_intake_records
         SET ${fields.map((field) => `\`${field}\` = ?`).join(", ")}
         WHERE intake_id = ?`,
        [
            ...fields.map((field) => normalizeValue(updateData[field])),
            validId
        ]
    );

    if (!result.affectedRows) {
        const rows = await executeQuery(
            pool,
            `SELECT intake_id
             FROM diet_intake_records
             WHERE intake_id = ?`,
            [validId]
        );

        if (!rows.length) {
            throw createError("Diet intake record not found", 404);
        }
    }

    return {
        intake_id: validId,
        message: "Diet intake updated successfully"
    };
};

// ======================================================
// DELETE DIET INTAKE
// ======================================================

exports.deleteIntake = async (intakeId) => {
    const validId = validateId(intakeId, "Intake ID");

    const result = await executeQuery(
        pool,
        `UPDATE diet_intake_records
         SET is_active = 0
         WHERE intake_id = ?
           AND is_active = 1`,
        [validId]
    );

    if (!result.affectedRows) {
        throw createError("Diet intake record not found or already inactive", 404);
    }

    return {
        intake_id: validId,
        is_active: 0,
        message: "Diet intake deleted successfully"
    };
};
