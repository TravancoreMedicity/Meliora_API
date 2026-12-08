const { pool } = require('../../config/database');

module.exports = {
    // 1. Create Development Assessment Follow-Up Form & Details
    createDevFollowUp: (data, callBack) => {
        const {
            assignment_id,
            pt_no,
            mrdNo,
            informant,
            edd,
            assessment_date,
            date,
            assessment_time,
            time,
            birth_weight_kg,
            birthWeight,
            birth_hc_cm,
            birthHc,
            gestational_age,
            gestationalAge,
            examiner_name,
            examinerName,
            examiner_signature,
            signature,
            created_by = 1,
            visits = []
        } = data;

        const validAssignmentId = assignment_id || 1;
        const validPtNo = String(pt_no || mrdNo || '').trim();
        const validInformant = informant || 'Mother';
        const validEdd = edd ? new Date(edd).toISOString().split('T')[0] : null;
        const validAssDate = assessment_date || date ? new Date(assessment_date || date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
        const validAssTime = assessment_time || time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const validBirthWeight = birth_weight_kg || birthWeight || null;
        const validBirthHc = birth_hc_cm || birthHc || null;
        const validGestationalAge = gestational_age || gestationalAge || 'Term';
        const validExaminer = examiner_name || examinerName || '';
        const validSignature = examiner_signature || signature || '';

        const targetFollowupId = data.followup_id || data.id || null;
        const checkSql = targetFollowupId
            ? `SELECT followup_id FROM therapy_dev_followup_main WHERE followup_id = ? AND is_active = 1`
            : `SELECT followup_id FROM therapy_dev_followup_main WHERE pt_no = ? AND assessment_date = ? AND is_active = 1`;
        const checkParams = targetFollowupId ? [targetFollowupId] : [validPtNo, validAssDate];

        pool.query(checkSql, checkParams, (chkErr, chkRows) => {
            if (!chkErr && chkRows && chkRows.length > 0 && chkRows[0].followup_id) {
                return module.exports.updateDevFollowUp(chkRows[0].followup_id, data, (uErr, uRes) => {
                    if (uErr) return callBack(uErr);
                    return callBack(null, { followup_id: chkRows[0].followup_id, insertId: chkRows[0].followup_id, isUpdate: true });
                });
            }

            // Step 1: Insert Master Record
            pool.query(
                `INSERT INTO therapy_dev_followup_main 
                (assignment_id, pt_no, informant, edd, assessment_date, assessment_time, birth_weight_kg, birth_hc_cm, gestational_age, examiner_name, examiner_signature, created_by) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    validAssignmentId, validPtNo, validInformant, validEdd, validAssDate,
                    validAssTime, validBirthWeight, validBirthHc, validGestationalAge,
                    validExaminer, validSignature, created_by
                ],
                (error, mainResults) => {
                    if (error) {
                        console.error("Error inserting into therapy_dev_followup_main:", error);
                        return callBack(error);
                    }

                    const followup_id = mainResults.insertId;

                    // Step 2: Insert Visits & Detail Tables if visits array is provided
                    if (!Array.isArray(visits) || visits.length === 0) {
                        return callBack(null, { followup_id, insertId: followup_id });
                    }

                    let completedCount = 0;
                    let hasError = false;

                    visits.forEach((v, idx) => {
                        const visitOrder = idx + 1;
                        const visitDate = v.visit_date || v.date ? new Date(v.visit_date || v.date).toISOString().split('T')[0] : validAssDate;

                        // Detail 1: Visits (Physical Growth & Motor Development)
                        const vWeight = v.weight_kg || v.weightKg || null;
                        const vHeadHc = v.head_circumference_cm || v.headCircumferenceCm || null;
                        const vLength = v.length_cm || v.lengthCm || null;
                        const vCorrectedAge = v.corrected_age_mos || v.correctedAgeMos || '';
                        const vHeadCtrl = v.head_control_gr || v.headControlGr || '';
                        const vSitting = v.sitting_gr || v.sittingGr || '';
                        const vStanding = v.standing_gr || v.standingGr || '';
                        const vTdsc = v.tdsc_result || v.tdsc || 'Normal';

                        // Detail 2: At Angles (Tone & Flexibility Evaluation)
                        const vAddAngle = v.add_angle || v.addAngle || '';
                        const vHeelToEar = v.heel_to_ear || v.heelToEar || '';
                        const vPopAngle = v.pop_angle || v.popAngle || '';
                        const vDorsiflexion = v.dorsiflexion || '';
                        const vScarfSign = v.scarf_sign || v.scarfSign || '';

                        // Detail 3: DDST Domains & Impression
                        const vPersonalSocial = v.personal_social || v.personalSocial || '';
                        const vFineMotor = v.fine_motor || v.fineMotor || '';
                        const vLanguage = v.language || '';
                        const vGrossMotor = v.gross_motor || v.grossMotor || '';
                        const vImpression = v.impression || '';

                        pool.query(
                            `INSERT INTO therapy_dev_followup_visits 
                        (followup_id, visit_order, visit_date, corrected_age_mos, weight_kg, head_circumference_cm, length_cm, head_control_gr, sitting_gr, standing_gr, tdsc_result, created_by) 
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                            [followup_id, visitOrder, visitDate, vCorrectedAge, vWeight, vHeadHc, vLength, vHeadCtrl, vSitting, vStanding, vTdsc, created_by],
                            (vErr) => {
                                if (vErr && !hasError) {
                                    hasError = true;
                                    console.error("Error inserting therapy_dev_followup_visits:", vErr);
                                    return callBack(vErr);
                                }

                                pool.query(
                                    `INSERT INTO therapy_dev_followup_at_angles 
                                (followup_id, visit_order, visit_date, add_angle, heel_to_ear, pop_angle, dorsiflexion, scarf_sign, created_by) 
                                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                    [followup_id, visitOrder, visitDate, vAddAngle, vHeelToEar, vPopAngle, vDorsiflexion, vScarfSign, created_by],
                                    (aErr) => {
                                        if (aErr && !hasError) {
                                            hasError = true;
                                            console.error("Error inserting therapy_dev_followup_at_angles:", aErr);
                                            return callBack(aErr);
                                        }

                                        pool.query(
                                            `INSERT INTO therapy_dev_followup_ddst_domains 
                                        (followup_id, visit_order, visit_date, personal_social, fine_motor, language, gross_motor, impression, created_by) 
                                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                            [followup_id, visitOrder, visitDate, vPersonalSocial, vFineMotor, vLanguage, vGrossMotor, vImpression, created_by],
                                            (dErr) => {
                                                if (dErr && !hasError) {
                                                    hasError = true;
                                                    console.error("Error inserting therapy_dev_followup_ddst_domains:", dErr);
                                                    return callBack(dErr);
                                                }

                                                completedCount++;
                                                if (completedCount === visits.length && !hasError) {
                                                    return callBack(null, { followup_id, insertId: followup_id });
                                                }
                                            }
                                        );
                                    }
                                );
                            }
                        );
                    });
                }
            );
        });
    },

    // 2. Update Development Assessment Follow-Up Form & Details
    updateDevFollowUp: (followupId, data, callBack) => {
        const {
            informant,
            edd,
            assessment_date,
            date,
            assessment_time,
            time,
            birth_weight_kg,
            birthWeight,
            birth_hc_cm,
            birthHc,
            gestational_age,
            gestationalAge,
            examiner_name,
            examinerName,
            examiner_signature,
            signature,
            edited_by = 1,
            visits = []
        } = data;

        const validInformant = informant || 'Mother';
        const validEdd = edd ? new Date(edd).toISOString().split('T')[0] : null;
        const validAssDate = assessment_date || date ? new Date(assessment_date || date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
        const validAssTime = assessment_time || time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const validBirthWeight = birth_weight_kg || birthWeight || null;
        const validBirthHc = birth_hc_cm || birthHc || null;
        const validGestationalAge = gestational_age || gestationalAge || 'Term';
        const validExaminer = examiner_name || examinerName || '';
        const validSignature = examiner_signature || signature || '';

        // Step 1: Update Master Record
        pool.query(
            `UPDATE therapy_dev_followup_main 
            SET informant = ?, edd = ?, assessment_date = ?, assessment_time = ?, 
                birth_weight_kg = ?, birth_hc_cm = ?, gestational_age = ?, 
                examiner_name = ?, examiner_signature = ?, edited_by = ?, edited_date = CURRENT_TIMESTAMP 
            WHERE followup_id = ? AND is_active = 1`,
            [
                validInformant, validEdd, validAssDate, validAssTime,
                validBirthWeight, validBirthHc, validGestationalAge,
                validExaminer, validSignature, edited_by, followupId
            ],
            (error, mainResults) => {
                if (error) {
                    console.error("Error updating therapy_dev_followup_main:", error);
                    return callBack(error);
                }

                // Step 2: Delete Existing Details for clean refresh
                pool.query(
                    `DELETE FROM therapy_dev_followup_visits WHERE followup_id = ?`,
                    [followupId],
                    () => {
                        pool.query(
                            `DELETE FROM therapy_dev_followup_at_angles WHERE followup_id = ?`,
                            [followupId],
                            () => {
                                pool.query(
                                    `DELETE FROM therapy_dev_followup_ddst_domains WHERE followup_id = ?`,
                                    [followupId],
                                    () => {
                                        if (!Array.isArray(visits) || visits.length === 0) {
                                            return callBack(null, mainResults);
                                        }

                                        let completedCount = 0;
                                        let hasError = false;

                                        visits.forEach((v, idx) => {
                                            const visitOrder = idx + 1;
                                            const visitDate = v.visit_date || v.date ? new Date(v.visit_date || v.date).toISOString().split('T')[0] : validAssDate;

                                            const vWeight = v.weight_kg || v.weightKg || null;
                                            const vHeadHc = v.head_circumference_cm || v.headCircumferenceCm || null;
                                            const vLength = v.length_cm || v.lengthCm || null;
                                            const vCorrectedAge = v.corrected_age_mos || v.correctedAgeMos || '';
                                            const vHeadCtrl = v.head_control_gr || v.headControlGr || '';
                                            const vSitting = v.sitting_gr || v.sittingGr || '';
                                            const vStanding = v.standing_gr || v.standingGr || '';
                                            const vTdsc = v.tdsc_result || v.tdsc || 'Normal';

                                            const vAddAngle = v.add_angle || v.addAngle || '';
                                            const vHeelToEar = v.heel_to_ear || v.heelToEar || '';
                                            const vPopAngle = v.pop_angle || v.popAngle || '';
                                            const vDorsiflexion = v.dorsiflexion || '';
                                            const vScarfSign = v.scarf_sign || v.scarfSign || '';

                                            const vPersonalSocial = v.personal_social || v.personalSocial || '';
                                            const vFineMotor = v.fine_motor || v.fineMotor || '';
                                            const vLanguage = v.language || '';
                                            const vGrossMotor = v.gross_motor || v.grossMotor || '';
                                            const vImpression = v.impression || '';

                                            pool.query(
                                                `INSERT INTO therapy_dev_followup_visits 
                                                (followup_id, visit_order, visit_date, corrected_age_mos, weight_kg, head_circumference_cm, length_cm, head_control_gr, sitting_gr, standing_gr, tdsc_result, edited_by) 
                                                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                                [followupId, visitOrder, visitDate, vCorrectedAge, vWeight, vHeadHc, vLength, vHeadCtrl, vSitting, vStanding, vTdsc, edited_by],
                                                (vErr) => {
                                                    if (vErr && !hasError) {
                                                        hasError = true;
                                                        return callBack(vErr);
                                                    }

                                                    pool.query(
                                                        `INSERT INTO therapy_dev_followup_at_angles 
                                                        (followup_id, visit_order, visit_date, add_angle, heel_to_ear, pop_angle, dorsiflexion, scarf_sign, edited_by) 
                                                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                                        [followupId, visitOrder, visitDate, vAddAngle, vHeelToEar, vPopAngle, vDorsiflexion, vScarfSign, edited_by],
                                                        (aErr) => {
                                                            if (aErr && !hasError) {
                                                                hasError = true;
                                                                return callBack(aErr);
                                                            }

                                                            pool.query(
                                                                `INSERT INTO therapy_dev_followup_ddst_domains 
                                                                (followup_id, visit_order, visit_date, personal_social, fine_motor, language, gross_motor, impression, edited_by) 
                                                                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                                                [followupId, visitOrder, visitDate, vPersonalSocial, vFineMotor, vLanguage, vGrossMotor, vImpression, edited_by],
                                                                (dErr) => {
                                                                    if (dErr && !hasError) {
                                                                        hasError = true;
                                                                        return callBack(dErr);
                                                                    }

                                                                    completedCount++;
                                                                    if (completedCount === visits.length && !hasError) {
                                                                        return callBack(null, mainResults);
                                                                    }
                                                                }
                                                            );
                                                        }
                                                    );
                                                }
                                            );
                                        });
                                    }
                                );
                            }
                        );
                    }
                );
            }
        );
    },

    // Helper: Join and format detail records into clean visit objects for response
    getAllDevFollowUpHistory: (callBack) => {
        pool.query(
            `SELECT 
                fm.followup_id, fm.assignment_id, fm.pt_no, fm.informant, COALESCE(tp.edd, fm.edd) AS edd, 
                fm.assessment_date, fm.assessment_time, fm.birth_weight_kg, fm.birth_hc_cm, 
                fm.gestational_age, fm.examiner_name, fm.examiner_signature, fm.created_date, 
                fm.created_by, fm.edited_date, fm.edited_by,
                tp.ptc_ptname AS patient_name, tp.ptd_dob AS dob, tp.ptc_sex AS gender,
                tp.ptn_yearage AS ageYears, tp.ptn_monthage AS ageMonths
            FROM therapy_dev_followup_main fm
            LEFT JOIN therapy_patient tp ON fm.pt_no = tp.pt_no
            WHERE fm.is_active = 1
            ORDER BY fm.followup_id DESC`,
            [],
            (error, mainRecords) => {
                if (error) {
                    console.error("Error fetching therapy_dev_followup_main history:", error);
                    return callBack(error);
                }

                if (!mainRecords || mainRecords.length === 0) {
                    return callBack(null, []);
                }

                const followupIds = mainRecords.map(r => r.followup_id);

                // Fetch detail tables
                pool.query(
                    `SELECT * FROM therapy_dev_followup_visits WHERE followup_id IN (?) ORDER BY visit_order ASC`,
                    [followupIds],
                    (vErr, vRows) => {
                        pool.query(
                            `SELECT * FROM therapy_dev_followup_at_angles WHERE followup_id IN (?) ORDER BY visit_order ASC`,
                            [followupIds],
                            (aErr, aRows) => {
                                pool.query(
                                    `SELECT * FROM therapy_dev_followup_ddst_domains WHERE followup_id IN (?) ORDER BY visit_order ASC`,
                                    [followupIds],
                                    (dErr, dRows) => {
                                        const vMap = (vRows || []).reduce((acc, row) => {
                                            acc[row.followup_id] = acc[row.followup_id] || {};
                                            acc[row.followup_id][row.visit_order] = row;
                                            return acc;
                                        }, {});

                                        const aMap = (aRows || []).reduce((acc, row) => {
                                            acc[row.followup_id] = acc[row.followup_id] || {};
                                            acc[row.followup_id][row.visit_order] = row;
                                            return acc;
                                        }, {});

                                        const dMap = (dRows || []).reduce((acc, row) => {
                                            acc[row.followup_id] = acc[row.followup_id] || {};
                                            acc[row.followup_id][row.visit_order] = row;
                                            return acc;
                                        }, {});

                                        const formattedData = mainRecords.map(m => {
                                            const fId = m.followup_id;
                                            const visitsMapForId = vMap[fId] || {};
                                            const orders = Array.from(new Set([
                                                ...Object.keys(visitsMapForId),
                                                ...Object.keys(aMap[fId] || {}),
                                                ...Object.keys(dMap[fId] || {})
                                            ])).map(Number).sort((a, b) => a - b);

                                            const visitsList = orders.map(ord => {
                                                const vItem = (vMap[fId] && vMap[fId][ord]) || {};
                                                const aItem = (aMap[fId] && aMap[fId][ord]) || {};
                                                const dItem = (dMap[fId] && dMap[fId][ord]) || {};

                                                const vDate = vItem.visit_date || aItem.visit_date || dItem.visit_date || m.assessment_date;

                                                return {
                                                    visit_id: vItem.visit_id,
                                                    visit_order: ord,
                                                    date: vDate ? new Date(vDate).toISOString().split('T')[0] : '',
                                                    visit_date: vDate ? new Date(vDate).toISOString().split('T')[0] : '',
                                                    correctedAgeMos: vItem.corrected_age_mos || '',
                                                    corrected_age_mos: vItem.corrected_age_mos || '',
                                                    weightKg: vItem.weight_kg !== null ? String(vItem.weight_kg) : '',
                                                    weight_kg: vItem.weight_kg,
                                                    headCircumferenceCm: vItem.head_circumference_cm !== null ? String(vItem.head_circumference_cm) : '',
                                                    head_circumference_cm: vItem.head_circumference_cm,
                                                    lengthCm: vItem.length_cm !== null ? String(vItem.length_cm) : '',
                                                    length_cm: vItem.length_cm,
                                                    headControlGr: vItem.head_control_gr || '',
                                                    head_control_gr: vItem.head_control_gr || '',
                                                    sittingGr: vItem.sitting_gr || '',
                                                    sitting_gr: vItem.sitting_gr || '',
                                                    standingGr: vItem.standing_gr || '',
                                                    standing_gr: vItem.standing_gr || '',
                                                    tdsc: vItem.tdsc_result || 'Normal',
                                                    tdsc_result: vItem.tdsc_result || 'Normal',

                                                    // At Angles
                                                    addAngle: aItem.add_angle || '',
                                                    add_angle: aItem.add_angle || '',
                                                    heelToEar: aItem.heel_to_ear || '',
                                                    heel_to_ear: aItem.heel_to_ear || '',
                                                    popAngle: aItem.pop_angle || '',
                                                    pop_angle: aItem.pop_angle || '',
                                                    dorsiflexion: aItem.dorsiflexion || '',
                                                    scarfSign: aItem.scarf_sign || '',
                                                    scarf_sign: aItem.scarf_sign || '',

                                                    // DDST Domains
                                                    personalSocial: dItem.personal_social || '',
                                                    personal_social: dItem.personal_social || '',
                                                    fineMotor: dItem.fine_motor || '',
                                                    fine_motor: dItem.fine_motor || '',
                                                    language: dItem.language || '',
                                                    grossMotor: dItem.gross_motor || '',
                                                    gross_motor: dItem.gross_motor || '',
                                                    impression: dItem.impression || ''
                                                };
                                            });

                                            return {
                                                followup_id: m.followup_id,
                                                id: m.followup_id,
                                                assignment_id: m.assignment_id,
                                                pt_no: m.pt_no,
                                                mrdNo: m.pt_no,
                                                name: m.patient_name || '',
                                                patient_name: m.patient_name || '',
                                                dob: m.dob ? new Date(m.dob).toISOString().split('T')[0] : '',
                                                gender: m.gender || '',
                                                ageYears: m.ageYears || '',
                                                ageMonths: m.ageMonths || '',
                                                informant: m.informant || 'Mother',
                                                edd: m.edd ? new Date(m.edd).toISOString().split('T')[0] : '',
                                                date: m.assessment_date ? new Date(m.assessment_date).toISOString().split('T')[0] : '',
                                                assessment_date: m.assessment_date ? new Date(m.assessment_date).toISOString().split('T')[0] : '',
                                                time: m.assessment_time || '',
                                                assessment_time: m.assessment_time || '',
                                                birthWeight: m.birth_weight_kg !== null ? String(m.birth_weight_kg) : '',
                                                birth_weight_kg: m.birth_weight_kg,
                                                birthHc: m.birth_hc_cm !== null ? String(m.birth_hc_cm) : '',
                                                birth_hc_cm: m.birth_hc_cm,
                                                gestationalAge: m.gestational_age || 'Term',
                                                gestational_age: m.gestational_age || 'Term',
                                                examinerName: m.examiner_name || '',
                                                examiner_name: m.examiner_name || '',
                                                signature: m.examiner_signature || '',
                                                examiner_signature: m.examiner_signature || '',
                                                created_date: m.created_date,
                                                visits: visitsList
                                            };
                                        });

                                        return callBack(null, formattedData);
                                    }
                                );
                            }
                        );
                    }
                );
            }
        );
    },

    // 3. Fetch Follow-Up Records by Patient MRD Number (pt_no)
    getDevFollowUpByPtNo: (ptNo, callBack) => {
        pool.query(
            `SELECT 
                fm.followup_id, fm.assignment_id, fm.pt_no, fm.informant, COALESCE(tp.edd, fm.edd) AS edd, 
                fm.assessment_date, fm.assessment_time, fm.birth_weight_kg, fm.birth_hc_cm, 
                fm.gestational_age, fm.examiner_name, fm.examiner_signature, fm.created_date, 
                fm.created_by, fm.edited_date, fm.edited_by,
                tp.ptc_ptname AS patient_name, tp.ptd_dob AS dob, tp.ptc_sex AS gender,
                tp.ptn_yearage AS ageYears, tp.ptn_monthage AS ageMonths
            FROM therapy_dev_followup_main fm
            LEFT JOIN therapy_patient tp ON fm.pt_no = tp.pt_no
            WHERE fm.pt_no = ? AND fm.is_active = 1
            ORDER BY fm.followup_id DESC`,
            [ptNo],
            (error, mainRecords) => {
                if (error) {
                    console.error("Error fetching therapy_dev_followup_main by pt_no:", error);
                    return callBack(error);
                }

                if (!mainRecords || mainRecords.length === 0) {
                    return callBack(null, []);
                }

                const followupIds = mainRecords.map(r => r.followup_id);

                pool.query(
                    `SELECT * FROM therapy_dev_followup_visits WHERE followup_id IN (?) ORDER BY visit_order ASC`,
                    [followupIds],
                    (vErr, vRows) => {
                        pool.query(
                            `SELECT * FROM therapy_dev_followup_at_angles WHERE followup_id IN (?) ORDER BY visit_order ASC`,
                            [followupIds],
                            (aErr, aRows) => {
                                pool.query(
                                    `SELECT * FROM therapy_dev_followup_ddst_domains WHERE followup_id IN (?) ORDER BY visit_order ASC`,
                                    [followupIds],
                                    (dErr, dRows) => {
                                        const vMap = (vRows || []).reduce((acc, row) => {
                                            acc[row.followup_id] = acc[row.followup_id] || {};
                                            acc[row.followup_id][row.visit_order] = row;
                                            return acc;
                                        }, {});

                                        const aMap = (aRows || []).reduce((acc, row) => {
                                            acc[row.followup_id] = acc[row.followup_id] || {};
                                            acc[row.followup_id][row.visit_order] = row;
                                            return acc;
                                        }, {});

                                        const dMap = (dRows || []).reduce((acc, row) => {
                                            acc[row.followup_id] = acc[row.followup_id] || {};
                                            acc[row.followup_id][row.visit_order] = row;
                                            return acc;
                                        }, {});

                                        const formattedData = mainRecords.map(m => {
                                            const fId = m.followup_id;
                                            const visitsMapForId = vMap[fId] || {};
                                            const orders = Array.from(new Set([
                                                ...Object.keys(visitsMapForId),
                                                ...Object.keys(aMap[fId] || {}),
                                                ...Object.keys(dMap[fId] || {})
                                            ])).map(Number).sort((a, b) => a - b);

                                            const visitsList = orders.map(ord => {
                                                const vItem = (vMap[fId] && vMap[fId][ord]) || {};
                                                const aItem = (aMap[fId] && aMap[fId][ord]) || {};
                                                const dItem = (dMap[fId] && dMap[fId][ord]) || {};

                                                const vDate = vItem.visit_date || aItem.visit_date || dItem.visit_date || m.assessment_date;

                                                return {
                                                    visit_id: vItem.visit_id,
                                                    visit_order: ord,
                                                    date: vDate ? new Date(vDate).toISOString().split('T')[0] : '',
                                                    visit_date: vDate ? new Date(vDate).toISOString().split('T')[0] : '',
                                                    correctedAgeMos: vItem.corrected_age_mos || '',
                                                    corrected_age_mos: vItem.corrected_age_mos || '',
                                                    weightKg: vItem.weight_kg !== null ? String(vItem.weight_kg) : '',
                                                    weight_kg: vItem.weight_kg,
                                                    headCircumferenceCm: vItem.head_circumference_cm !== null ? String(vItem.head_circumference_cm) : '',
                                                    head_circumference_cm: vItem.head_circumference_cm,
                                                    lengthCm: vItem.length_cm !== null ? String(vItem.length_cm) : '',
                                                    length_cm: vItem.length_cm,
                                                    headControlGr: vItem.head_control_gr || '',
                                                    head_control_gr: vItem.head_control_gr || '',
                                                    sittingGr: vItem.sitting_gr || '',
                                                    sitting_gr: vItem.sitting_gr || '',
                                                    standingGr: vItem.standing_gr || '',
                                                    standing_gr: vItem.standing_gr || '',
                                                    tdsc: vItem.tdsc_result || 'Normal',
                                                    tdsc_result: vItem.tdsc_result || 'Normal',

                                                    // At Angles
                                                    addAngle: aItem.add_angle || '',
                                                    add_angle: aItem.add_angle || '',
                                                    heelToEar: aItem.heel_to_ear || '',
                                                    heel_to_ear: aItem.heel_to_ear || '',
                                                    popAngle: aItem.pop_angle || '',
                                                    pop_angle: aItem.pop_angle || '',
                                                    dorsiflexion: aItem.dorsiflexion || '',
                                                    scarfSign: aItem.scarf_sign || '',
                                                    scarf_sign: aItem.scarf_sign || '',

                                                    // DDST Domains
                                                    personalSocial: dItem.personal_social || '',
                                                    personal_social: dItem.personal_social || '',
                                                    fineMotor: dItem.fine_motor || '',
                                                    fine_motor: dItem.fine_motor || '',
                                                    language: dItem.language || '',
                                                    grossMotor: dItem.gross_motor || '',
                                                    gross_motor: dItem.gross_motor || '',
                                                    impression: dItem.impression || ''
                                                };
                                            });

                                            return {
                                                followup_id: m.followup_id,
                                                id: m.followup_id,
                                                assignment_id: m.assignment_id,
                                                pt_no: m.pt_no,
                                                mrdNo: m.pt_no,
                                                name: m.patient_name || '',
                                                patient_name: m.patient_name || '',
                                                dob: m.dob ? new Date(m.dob).toISOString().split('T')[0] : '',
                                                gender: m.gender || '',
                                                ageYears: m.ageYears || '',
                                                ageMonths: m.ageMonths || '',
                                                informant: m.informant || 'Mother',
                                                edd: m.edd ? new Date(m.edd).toISOString().split('T')[0] : '',
                                                date: m.assessment_date ? new Date(m.assessment_date).toISOString().split('T')[0] : '',
                                                assessment_date: m.assessment_date ? new Date(m.assessment_date).toISOString().split('T')[0] : '',
                                                time: m.assessment_time || '',
                                                assessment_time: m.assessment_time || '',
                                                birthWeight: m.birth_weight_kg !== null ? String(m.birth_weight_kg) : '',
                                                birth_weight_kg: m.birth_weight_kg,
                                                birthHc: m.birth_hc_cm !== null ? String(m.birth_hc_cm) : '',
                                                birth_hc_cm: m.birth_hc_cm,
                                                gestationalAge: m.gestational_age || 'Term',
                                                gestational_age: m.gestational_age || 'Term',
                                                examinerName: m.examiner_name || '',
                                                examiner_name: m.examiner_name || '',
                                                signature: m.examiner_signature || '',
                                                examiner_signature: m.examiner_signature || '',
                                                created_date: m.created_date,
                                                visits: visitsList
                                            };
                                        });

                                        return callBack(null, formattedData);
                                    }
                                );
                            }
                        );
                    }
                );
            }
        );
    },

    // 4. Fetch Single Follow-Up Record by followup_id
    getDevFollowUpById: (followupId, callBack) => {
        module.exports.getAllDevFollowUpHistory((err, results) => {
            if (err) return callBack(err);
            const found = results.find(r => String(r.followup_id) === String(followupId));
            return callBack(null, found || null);
        });
    },

    // 5. Delete (Soft Delete) Development Assessment Follow-Up Form
    deleteDevFollowUp: (followupId, callBack) => {
        pool.query(
            `UPDATE therapy_dev_followup_main 
            SET is_active = 0, edited_date = CURRENT_TIMESTAMP 
            WHERE followup_id = ?`,
            [followupId],
            (error, results) => {
                if (error) {
                    console.error("Error deleting therapy_dev_followup_main:", error);
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    }
};
