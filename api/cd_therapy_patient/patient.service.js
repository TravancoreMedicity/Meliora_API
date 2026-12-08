const { pool } = require('../../config/database');

module.exports = {
    getTherapyPatients: (callBack) => {
        pool.query(
            `SELECT 
                patient_id, ptc_ptname, pt_no, ptd_dob, edd, ptn_yearage, ptn_monthage, ptn_dayage, 
                ptc_sex, ptc_mobile, ptd_loadd1, ptd_loadd2, ptd_loadd3, created_date, 
                created_by, edited_date, edited_by 
            FROM therapy_patient 
            ORDER BY patient_id DESC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getTherapyVisits: (callBack) => {
        pool.query(
            `SELECT 
                visit_slno, vsc_slno, pt_no, vsn_token, vsd_date, do_code, doctor_name, visit_status, 
                therapy_required, therapy_status, created_date, created_by, edited_date, edited_by 
            FROM therapy_visits 
            ORDER BY visit_slno DESC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getTherapyVisitDetails: (callBack) => {
        pool.query(
            `SELECT 
                tvd.detail_slno, tvd.vsc_slno, tvd.pt_no, tvd.vsn_token, tvd.vsd_date, tvd.visit_status, 
                tvd.therapy_type_id, tvd.em_id, tvd.room_id, tvd.therapy_status, tvd.remarks, 
                tvd.created_date, tvd.created_by, tvd.edited_date, tvd.edited_by,
                tp.ptc_ptname, tp.ptd_dob, tp.edd, tp.ptn_yearage, tp.ptn_monthage, tp.ptn_dayage, tp.ptc_sex, tp.ptc_mobile,
                tv.doctor_name, tv.do_code,
                tt.therapy_name,
                tm.therapist_name,
                tr.room_name,
                ta.assignment_id,
                ts.session_status,
                ts.paused_em_id,
                ts.paused_room_id,
                ts.paused_therapist_name,
                ts.paused_room_name,
                tss.therapist_observation,
                tss.patient_response,
                tss.next_visit_date,
                tss.remarks AS summary_remarks
            FROM therapy_visit_details tvd
            LEFT JOIN therapy_patient tp ON tvd.pt_no = tp.pt_no
            LEFT JOIN therapy_visits tv ON (tvd.vsc_slno IS NOT NULL AND tvd.vsc_slno != '' AND tvd.vsc_slno = tv.vsc_slno)
            LEFT JOIN therapy_types tt ON tvd.therapy_type_id = tt.therapy_type_id
            LEFT JOIN therapist_master tm ON tvd.em_id = tm.em_id
            LEFT JOIN therapy_rooms tr ON tvd.room_id = tr.room_id
            LEFT JOIN therapy_assignments ta ON (tvd.pt_no = ta.pt_no AND tvd.therapy_type_id = ta.therapy_type_id AND (tvd.vsc_slno = ta.vsc_slno OR ta.vsc_slno IS NULL))
            LEFT JOIN (
                SELECT ts1.assignment_id, ts1.pt_no, ts1.session_id, ts1.session_status, 
                       ts1.em_id AS paused_em_id, ts1.room_id AS paused_room_id,
                       tm_p.therapist_name AS paused_therapist_name,
                       tr_p.room_name AS paused_room_name
                FROM therapy_sessions ts1
                INNER JOIN (
                    SELECT MAX(session_id) AS max_session_id
                    FROM therapy_sessions
                    WHERE therapy_date = CURRENT_DATE()
                    GROUP BY pt_no, assignment_id
                ) ts2 ON ts1.session_id = ts2.max_session_id
                LEFT JOIN therapist_master tm_p ON ts1.em_id = tm_p.em_id
                LEFT JOIN therapy_rooms tr_p ON ts1.room_id = tr_p.room_id
            ) ts ON (
                (ta.assignment_id IS NOT NULL AND ts.assignment_id = ta.assignment_id) OR
                (ts.pt_no = tvd.pt_no)
            )
            LEFT JOIN (
                SELECT tss1.assignment_id, tss1.session_id, tss1.therapist_observation, tss1.patient_response, tss1.next_visit_date, tss1.remarks
                FROM therapy_session_summaries tss1
                INNER JOIN (
                    SELECT assignment_id, MAX(summary_id) AS max_summary_id
                    FROM therapy_session_summaries
                    GROUP BY assignment_id
                ) tss2 ON tss1.summary_id = tss2.max_summary_id
            ) tss ON (
                (ta.assignment_id IS NOT NULL AND tss.assignment_id = ta.assignment_id) OR
                (tvd.detail_slno IS NOT NULL AND tss.assignment_id = tvd.detail_slno)
            )
            ORDER BY tvd.detail_slno DESC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    assignTherapy: (data, callBack) => {
        const {
            vsc_slno,
            pt_no,
            vsn_token,
            vsd_date,
            visit_status = 'Completed',
            therapy_type_ids = [],
            em_id = 1,
            room_id = 1,
            remarks = '',
            created_by = 'admin'
        } = data;

        const dateVal = vsd_date || new Date().toISOString().split('T')[0];
        const safeEmId = (em_id !== null && em_id !== undefined && em_id !== '') ? em_id : null;
        const safeRoomId = (room_id !== null && room_id !== undefined && room_id !== '') ? room_id : null;

        if (!therapy_type_ids || therapy_type_ids.length === 0) {
            return callBack(null, { success: 1 });
        }

        pool.getConnection((err, connection) => {
            if (err) {
                console.error("Error getting database connection:", err);
                return callBack(err);
            }

            connection.beginTransaction((transErr) => {
                if (transErr) {
                    connection.release();
                    console.error("Error starting transaction:", transErr);
                    return callBack(transErr);
                }

                // 1. Delete existing Pending details for this visit to handle reassignment / updates cleanly
                const deletePendingQuery = `DELETE FROM therapy_visit_details 
                    WHERE ((vsc_slno = ? AND vsc_slno != '') OR (pt_no = ? AND DATE(vsd_date) = DATE(?))) 
                    AND therapy_status = 'Pending'`;

                connection.query(deletePendingQuery, [vsc_slno, pt_no, dateVal], (delErr) => {
                    if (delErr) {
                        console.warn("Notice: Delete pending details warning:", delErr.message);
                    }

                    // 2. Check any remaining non-pending (e.g. In Session / Completed) therapy_type_ids for this visit
                    const getExistingQuery = `SELECT therapy_type_id FROM therapy_visit_details 
                        WHERE ((vsc_slno = ? AND vsc_slno != '') OR (pt_no = ? AND DATE(vsd_date) = DATE(?)))`;

                    connection.query(getExistingQuery, [vsc_slno, pt_no, dateVal], (existErr, existRows) => {
                        const existingTypeIds = new Set((existRows || []).map(r => Number(r.therapy_type_id)));

                        // Filter therapy_type_ids to insert newly added / non-duplicate ones
                        const newTypeIdsToInsert = therapy_type_ids.filter(id => !existingTypeIds.has(Number(id)));

                        // Update remarks on all existing records for this visit
                        const updateRemarksQuery = `UPDATE therapy_visit_details 
                            SET remarks = ? 
                            WHERE (vsc_slno = ? AND vsc_slno != '') OR (pt_no = ? AND DATE(vsd_date) = DATE(?))`;

                        connection.query(updateRemarksQuery, [remarks, vsc_slno, pt_no, dateVal], (remErr) => {
                            if (remErr) {
                                console.warn("Notice: Update remarks warning:", remErr.message);
                            }

                            const doInsertNew = () => {
                                if (newTypeIdsToInsert.length === 0) {
                                    return updateVisitsTable();
                                }

                                const detailValues = newTypeIdsToInsert.map(type_id => [
                                    vsc_slno,
                                    pt_no,
                                    vsn_token,
                                    dateVal,
                                    visit_status,
                                    type_id,
                                    safeEmId,
                                    safeRoomId,
                                    'Pending',
                                    remarks,
                                    created_by
                                ]);

                                const detailQuery = `INSERT INTO therapy_visit_details 
                                    (vsc_slno, pt_no, vsn_token, vsd_date, visit_status, therapy_type_id, em_id, room_id, therapy_status, remarks, created_by)
                                    VALUES ?`;

                                connection.query(detailQuery, [detailValues], (err1) => {
                                    if (err1) {
                                        return connection.rollback(() => {
                                            connection.release();
                                            console.error("Error inserting into therapy_visit_details:", err1);
                                            return callBack(err1);
                                        });
                                    }
                                    updateVisitsTable();
                                });
                            };

                            const updateVisitsTable = () => {
                                const updateVisitQuery = `UPDATE therapy_visits 
                                    SET therapy_required = 1, therapy_status = 'Pending' 
                                    WHERE (vsc_slno = ? AND vsc_slno != '') OR (pt_no = ? AND DATE(vsd_date) = DATE(?))`;

                                connection.query(updateVisitQuery, [vsc_slno, pt_no, dateVal], (err2) => {
                                    if (err2) {
                                        console.warn("Notice: Update therapy_visits skipped/handled:", err2.message);
                                    }

                                    connection.commit((commitErr) => {
                                        if (commitErr) {
                                            return connection.rollback(() => {
                                                connection.release();
                                                console.error("Transaction commit failed:", commitErr);
                                                return callBack(commitErr);
                                            });
                                        }
                                        connection.release();
                                        return callBack(null, { success: 1 });
                                    });
                                });
                            };

                            doInsertNew();
                        });
                    });
                });
            });
        });
    },

    setTherapyNotRequired: (data, callBack) => {
        const { vsc_slno, pt_no, vsn_token } = data;
        pool.query(
            `UPDATE therapy_visits 
            SET therapy_required = 0, 
                therapy_status = 'Therapy Not Required' 
            WHERE (vsc_slno = ? AND vsc_slno != '') OR (pt_no = ? AND vsn_token = ?)`,
            [vsc_slno, pt_no, vsn_token],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getTherapyAssignments: (callBack) => {
        pool.query(
            `SELECT 
                ta.assignment_id, 
                ta.pt_no, 
                ta.vsc_slno, 
                ta.do_code, 
                ta.therapy_type_id, 
                ta.em_id, 
                ta.room_id, 
                ta.therapy_required, 
                ta.therapy_status, 
                ta.doctor_notes, 
                ta.assignment_date, 
                ta.created_date, 
                ta.created_by, 
                ta.edited_date, 
                ta.edited_by,
                tp.ptc_ptname,
                tp.ptd_dob,
                tp.ptn_yearage,
                tp.ptn_monthage,
                tp.ptn_dayage,
                tp.ptc_sex,
                tp.ptc_mobile,
                tp.edd,
                tv.vsn_token,
                tv.doctor_name,
                tt.therapy_name,
                tm.therapist_name,
                tr.room_name,
                ts.session_status,
                ts.paused_em_id,
                ts.paused_room_id,
                ts.paused_therapist_name,
                ts.paused_room_name,
                tss.therapist_observation,
                tss.patient_response,
                tss.next_visit_date,
                tss.remarks AS summary_remarks
            FROM therapy_assignments ta
            LEFT JOIN therapy_patient tp ON ta.pt_no = tp.pt_no
            LEFT JOIN therapy_visits tv ON (ta.vsc_slno IS NOT NULL AND ta.vsc_slno != '' AND ta.vsc_slno = tv.vsc_slno)
            LEFT JOIN therapy_types tt ON ta.therapy_type_id = tt.therapy_type_id
            LEFT JOIN therapist_master tm ON ta.em_id = tm.em_id
            LEFT JOIN therapy_rooms tr ON ta.room_id = tr.room_id
            LEFT JOIN (
                SELECT ts1.assignment_id, ts1.pt_no, ts1.session_id, ts1.session_status, 
                       ts1.em_id AS paused_em_id, ts1.room_id AS paused_room_id,
                       tm_p.therapist_name AS paused_therapist_name,
                       tr_p.room_name AS paused_room_name
                FROM therapy_sessions ts1
                INNER JOIN (
                    SELECT MAX(session_id) AS max_session_id
                    FROM therapy_sessions
                    WHERE therapy_date = CURRENT_DATE()
                    GROUP BY pt_no, assignment_id
                ) ts2 ON ts1.session_id = ts2.max_session_id
                LEFT JOIN therapist_master tm_p ON ts1.em_id = tm_p.em_id
                LEFT JOIN therapy_rooms tr_p ON ts1.room_id = tr_p.room_id
            ) ts ON (
                (ta.assignment_id IS NOT NULL AND ts.assignment_id = ta.assignment_id) OR
                (ts.pt_no = ta.pt_no)
            )
            LEFT JOIN (
                SELECT tss1.assignment_id, tss1.session_id, tss1.therapist_observation, tss1.patient_response, tss1.next_visit_date, tss1.remarks
                FROM therapy_session_summaries tss1
                INNER JOIN (
                    SELECT assignment_id, MAX(summary_id) AS max_summary_id
                    FROM therapy_session_summaries
                    GROUP BY assignment_id
                ) tss2 ON tss1.summary_id = tss2.max_summary_id
            ) tss ON ta.assignment_id = tss.assignment_id
            GROUP BY ta.assignment_id
            ORDER BY ta.assignment_id DESC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    updateTherapyAssignment: (data, callBack) => {
        const { assignment_id, detail_slno, room_id, em_id, therapy_status, doctor_notes, edited_by, pt_no, therapy_type_id } = data;
        const targetDetail = detail_slno || assignment_id || 0;
        const targetAssg = assignment_id || detail_slno || 0;

        const updateDetailQuery = `
            UPDATE therapy_visit_details 
            SET 
                room_id = COALESCE(?, room_id),
                em_id = COALESCE(?, em_id),
                therapy_status = COALESCE(?, therapy_status),
                remarks = COALESCE(?, remarks),
                edited_by = ?,
                edited_date = CURRENT_TIMESTAMP
            WHERE detail_slno = ? OR (pt_no = ? AND therapy_type_id = ?)
        `;

        pool.query(
            updateDetailQuery,
            [room_id || null, em_id || null, therapy_status || null, doctor_notes || null, edited_by || 'therapist', targetDetail, pt_no || '', therapy_type_id || 0],
            (error, results) => {
                if (error) {
                    console.error("Error updating therapy_visit_details in updateTherapyAssignment:", error);
                }

                const updateAssgQuery = `
                    UPDATE therapy_assignments 
                    SET 
                        room_id = COALESCE(?, room_id),
                        em_id = COALESCE(?, em_id),
                        therapy_status = COALESCE(?, therapy_status),
                        doctor_notes = COALESCE(?, doctor_notes),
                        edited_by = ?,
                        edited_date = CURRENT_TIMESTAMP
                    WHERE assignment_id = ? OR (pt_no = ? AND therapy_type_id = ?)
                `;

                pool.query(
                    updateAssgQuery,
                    [room_id || null, em_id || null, therapy_status || null, doctor_notes || null, edited_by || 'therapist', targetAssg, pt_no || '', therapy_type_id || 0],
                    (err2, res2) => {
                        if (err2) {
                            console.warn("Notice: update therapy_assignments warning:", err2.message);
                        }
                        return callBack(null, results || res2 || { success: 1 });
                    }
                );
            }
        );
    },

    startTherapySession: (data, callBack) => {
        const {
            detail_slno,
            assignment_id,
            therapy_type_id,
            em_id,
            room_id,
            pt_no,
            vsc_slno,
            do_code = 'B001',
            vsn_token = 0,
            ptc_ptname = '',
            doctor_notes = '',
            created_by = 1
        } = data;

        pool.getConnection((err, connection) => {
            if (err) {
                console.error("Error getting database connection:", err);
                return callBack(err);
            }

            connection.beginTransaction((transErr) => {
                if (transErr) {
                    connection.release();
                    return callBack(transErr);
                }

                // Process 0: Validation check for Room or Therapist occupied by another active or assigned non-completed session, and check if already in session
                const checkConflictQuery = `
                    SELECT 'room' AS conflict_type, pt_no FROM therapy_room_live_status 
                    WHERE room_id = ? AND room_status IN ('In Session', 'Ongoing', 'Now Calling') AND (pt_no IS NOT NULL AND pt_no != ? AND pt_no != '')
                    UNION ALL
                    SELECT 'room' AS conflict_type, pt_no FROM therapy_visit_details 
                    WHERE room_id = ? AND therapy_status IN ('Pending', 'Waiting', 'In Session', 'Ongoing') AND (pt_no IS NOT NULL AND pt_no != ? AND pt_no != '') AND vsd_date = CURRENT_DATE()
                    UNION ALL
                    SELECT 'therapist' AS conflict_type, pt_no FROM therapy_visit_details 
                    WHERE em_id = ? AND therapy_status IN ('In Session', 'Ongoing') AND (pt_no IS NOT NULL AND pt_no != ? AND pt_no != '') AND vsd_date = CURRENT_DATE()
                    UNION ALL
                    SELECT 'already_in_session' AS conflict_type, pt_no FROM therapy_visit_details 
                    WHERE (detail_slno = ? OR (pt_no = ? AND therapy_type_id = ?)) AND therapy_status IN ('In Session', 'Ongoing') AND vsd_date = CURRENT_DATE()
                `;

                connection.query(checkConflictQuery, [room_id, pt_no, room_id, pt_no, em_id, pt_no, detail_slno || assignment_id || 0, pt_no, therapy_type_id], (conflictErr, conflictResults) => {
                    if (conflictErr) {
                        console.warn("Notice: Concurrency conflict pre-check warning:", conflictErr.message);
                    } else if (conflictResults && conflictResults.length > 0) {
                        const conflictType = conflictResults[0].conflict_type;
                        const busyPt = conflictResults[0].pt_no;
                        return connection.rollback(() => {
                            connection.release();
                            const msg = conflictType === 'already_in_session'
                                ? `Therapy session is already in progress for this patient.`
                                : conflictType === 'room'
                                    ? `Therapy Room #${room_id} is currently allocated/occupied by active session (MRD: ${busyPt}). It cannot be allocated to another therapy until completed.`
                                    : `Selected Therapist is currently conducting an active session with MRD: ${busyPt}. Please select an available therapist.`;
                            return callBack(new Error(msg));
                        });
                    }

                    // Process 1: Update therapy_visit_details table (em_id, room_id, therapy_status = 'In Session')
                    const updateDetailQuery = `UPDATE therapy_visit_details 
                        SET em_id = ?, 
                            room_id = ?, 
                            therapy_status = 'In Session', 
                            edited_by = ?, 
                            edited_date = CURRENT_TIMESTAMP 
                        WHERE detail_slno = ? OR (pt_no = ? AND therapy_type_id = ?)`;

                    connection.query(updateDetailQuery, [em_id, room_id, created_by, detail_slno || assignment_id || 0, pt_no, therapy_type_id], (err1) => {
                        if (err1) {
                            return connection.rollback(() => {
                                connection.release();
                                console.error("Process 1 failed (update therapy_visit_details):", err1);
                                return callBack(err1);
                            });
                        }

                        const vscVal = vsc_slno || `V${String(vsn_token).padStart(9, '0')}`;
                        const docCodeVal = (do_code || 'B001').substring(0, 4);

                        // Process 2: Check if an active/assigned record already exists in therapy_assignments for today to avoid duplicate entries
                        const checkAssgQuery = `SELECT assignment_id FROM therapy_assignments 
                            WHERE pt_no = ? AND therapy_type_id = ? AND assignment_date = CURRENT_DATE() LIMIT 1`;

                        const proceedWithLiveStatusAndSession = (assignmentIdToUse) => {
                            // Process 3: Upsert therapy_room_live_status
                            const checkLiveQuery = `SELECT status_id FROM therapy_room_live_status WHERE room_id = ?`;

                            connection.query(checkLiveQuery, [room_id], (checkErr, checkResult) => {
                                if (checkErr) {
                                    return connection.rollback(() => {
                                        connection.release();
                                        console.error("Process 3 check failed:", checkErr);
                                        return callBack(checkErr);
                                    });
                                }

                                let liveQuery;
                                let liveParams;

                                if (checkResult && checkResult.length > 0) {
                                    liveQuery = `UPDATE therapy_room_live_status 
                                    SET assignment_id = ?, 
                                        therapy_type_id = ?, 
                                        vsn_token = ?, 
                                        ptc_ptname = ?, 
                                        pt_no = ?, 
                                        em_id = ?, 
                                        room_status = 'In Session', 
                                        edited_by = ?, 
                                        edited_date = CURRENT_TIMESTAMP 
                                    WHERE room_id = ?`;
                                    liveParams = [assignmentIdToUse, therapy_type_id, vsn_token, ptc_ptname, pt_no, em_id, created_by, room_id];
                                } else {
                                    liveQuery = `INSERT INTO therapy_room_live_status 
                                    (assignment_id, room_id, therapy_type_id, vsn_token, ptc_ptname, pt_no, em_id, room_status, created_by, created_date) 
                                    VALUES (?, ?, ?, ?, ?, ?, ?, 'In Session', ?, CURRENT_TIMESTAMP)`;
                                    liveParams = [assignmentIdToUse, room_id, therapy_type_id, vsn_token, ptc_ptname, pt_no, em_id, created_by];
                                }

                                connection.query(liveQuery, liveParams, (err2) => {
                                    if (err2) {
                                        return connection.rollback(() => {
                                            connection.release();
                                            console.error("Process 3 failed (upsert therapy_room_live_status):", err2);
                                            return callBack(err2);
                                        });
                                    }

                                    // Process 4: Check if a session already exists in therapy_sessions today
                                    const checkSessionQuery = `SELECT session_id FROM therapy_sessions 
                                        WHERE assignment_id = ? AND therapy_date = CURRENT_DATE() LIMIT 1`;

                                    connection.query(checkSessionQuery, [assignmentIdToUse], (checkSessErr, existingSessions) => {
                                        if (!checkSessErr && existingSessions && existingSessions.length > 0) {
                                            const existingSessionId = existingSessions[0].session_id;
                                            const updateSessionQuery = `UPDATE therapy_sessions 
                                                SET em_id = ?, 
                                                    room_id = ?, 
                                                    session_status = 'Ongoing', 
                                                    edited_by = ?, 
                                                    edited_date = CURRENT_TIMESTAMP 
                                                WHERE session_id = ?`;

                                            connection.query(updateSessionQuery, [em_id, room_id, created_by, existingSessionId], (updateSessErr) => {
                                                if (updateSessErr) {
                                                    console.warn("Notice: Update therapy_sessions in startSession notice:", updateSessErr.message);
                                                }
                                                connection.commit((commitErr) => {
                                                    if (commitErr) {
                                                        return connection.rollback(() => {
                                                            connection.release();
                                                            return callBack(commitErr);
                                                        });
                                                    }
                                                    connection.release();
                                                    return callBack(null, { success: 1, assignment_id: assignmentIdToUse, session_id: existingSessionId });
                                                });
                                            });
                                        } else {
                                            const insertSessionQuery = `INSERT INTO therapy_sessions 
                                            (assignment_id, pt_no, vsc_slno, do_code, em_id, room_id, therapy_date, therapy_start_time, session_duration_minutes, session_status, vsn_token, created_by)
                                            VALUES (?, ?, ?, ?, ?, ?, CURRENT_DATE(), CURRENT_TIME(), 0, 'Ongoing', ?, ?)`;

                                            connection.query(insertSessionQuery, [assignmentIdToUse, pt_no, vscVal, docCodeVal, em_id, room_id, vsn_token, created_by], (err3) => {
                                                if (err3) {
                                                    console.warn("Notice: Insert into therapy_sessions handled/skipped:", err3.message);
                                                }

                                                connection.commit((commitErr) => {
                                                    if (commitErr) {
                                                        return connection.rollback(() => {
                                                            connection.release();
                                                            return callBack(commitErr);
                                                        });
                                                    }
                                                    connection.release();
                                                    return callBack(null, { success: 1, assignment_id: assignmentIdToUse });
                                                });
                                            });
                                        }
                                    });
                                });
                            });
                        };

                        connection.query(checkAssgQuery, [pt_no, therapy_type_id], (checkAssgErr, existingAssg) => {
                            if (!checkAssgErr && existingAssg && existingAssg.length > 0) {
                                const existingAssignmentId = existingAssg[0].assignment_id;
                                const updateAssgQuery = `UPDATE therapy_assignments 
                                    SET em_id = ?, room_id = ?, therapy_status = 'In Session', edited_by = ?, edited_date = CURRENT_TIMESTAMP 
                                    WHERE assignment_id = ?`;
                                connection.query(updateAssgQuery, [em_id, room_id, created_by, existingAssignmentId], () => {
                                    proceedWithLiveStatusAndSession(existingAssignmentId);
                                });
                            } else {
                                const insertAssgQuery = `INSERT INTO therapy_assignments 
                                (pt_no, vsc_slno, do_code, therapy_type_id, em_id, room_id, therapy_required, therapy_status, doctor_notes, assignment_date, created_by)
                                VALUES (?, ?, ?, ?, ?, ?, 1, 'In Session', ?, CURRENT_DATE(), ?)`;

                                connection.query(insertAssgQuery, [pt_no, vscVal, docCodeVal, therapy_type_id, em_id, room_id, doctor_notes, created_by], (errAssg, assgResult) => {
                                    if (errAssg) {
                                        console.warn("Notice: Insert into therapy_assignments handled/skipped:", errAssg.message);
                                    }
                                    const newAssignmentId = assgResult?.insertId || assignment_id || 1;
                                    proceedWithLiveStatusAndSession(newAssignmentId);
                                });
                            }
                        });
                    });
                });
            });
        });
    },

    pauseTherapySession: (data, callBack) => {
        const { detail_slno, assignment_id, room_id, edited_by = 'therapist', pt_no, therapy_type_id } = data;
        pool.getConnection((err, connection) => {
            if (err) return callBack(err);
            connection.beginTransaction((transErr) => {
                if (transErr) {
                    connection.release();
                    return callBack(transErr);
                }

                // 1. Update therapy_assignments: Set em_id to 0, room_id to 0, therapy_status to 'Pending'
                const q1b = `UPDATE therapy_assignments 
                    SET em_id = 0, 
                        room_id = 0, 
                        therapy_status = 'Pending', 
                        edited_by = ?, 
                        edited_date = CURRENT_TIMESTAMP 
                    WHERE assignment_id = ? OR (pt_no = ? AND therapy_type_id = ?)`;

                connection.query(q1b, [edited_by, assignment_id || 0, pt_no || '', therapy_type_id || 0], (errAssg) => {
                    if (errAssg) {
                        console.warn("Notice: Update therapy_assignments on pause warning:", errAssg.message);
                    }

                    // 2. Update therapy_visit_details: Set em_id to 0, room_id to 0, therapy_status to 'Pending'
                    const q1 = `UPDATE therapy_visit_details 
                        SET em_id = NULL, 
                            room_id = NULL, 
                            therapy_status = 'Pending', 
                            edited_by = ?, 
                            edited_date = CURRENT_TIMESTAMP 
                        WHERE detail_slno = ? OR (pt_no = ? AND therapy_type_id = ?)`;

                    connection.query(q1, [edited_by, detail_slno || assignment_id || 0, pt_no || '', therapy_type_id || 0], (err1) => {
                        if (err1) return connection.rollback(() => { connection.release(); callBack(err1); });

                        // 3. Update therapy_sessions -> 'Paused'
                        const q3 = `UPDATE therapy_sessions 
                            SET session_status = 'Paused', 
                                edited_by = ?, 
                                edited_date = CURRENT_TIMESTAMP 
                            WHERE (assignment_id = ? OR room_id = ? OR pt_no = ?) 
                              AND session_status = 'Ongoing' 
                              AND therapy_date = CURRENT_DATE()`;

                        connection.query(q3, [edited_by, assignment_id || 0, room_id || 1, pt_no || ''], (err3) => {
                            if (err3) {
                                console.warn("Notice: Update therapy_sessions on pause warning:", err3.message);
                            }

                            // 4. Update Token TV Display & Therapy Room Live Status:
                            // Check if another patient is assigned/waiting for this room today (excluding the paused patient)
                            const findNextPatientQuery = `
                                SELECT 
                                    tvd.detail_slno,
                                    tvd.assignment_id,
                                    tvd.pt_no,
                                    tvd.vsn_token,
                                    tvd.therapy_type_id,
                                    tvd.em_id,
                                    tvd.room_id,
                                    tvd.therapy_status,
                                    tp.ptc_ptname,
                                    tm.therapist_name
                                FROM therapy_visit_details tvd
                                LEFT JOIN therapy_patient tp ON tvd.pt_no = tp.pt_no
                                LEFT JOIN therapist_master tm ON tvd.em_id = tm.em_id
                                WHERE tvd.room_id = ? 
                                  AND tvd.vsd_date = CURRENT_DATE()
                                  AND (tvd.pt_no != ? OR tvd.detail_slno != ?)
                                  AND tvd.therapy_status IN ('In Session', 'Now Calling', 'Waiting', 'Pending')
                                ORDER BY 
                                    CASE WHEN tvd.therapy_status = 'In Session' THEN 1
                                         WHEN tvd.therapy_status = 'Now Calling' THEN 2
                                         WHEN tvd.therapy_status = 'Waiting' THEN 3
                                         ELSE 4 END,
                                    tvd.vsn_token ASC,
                                    tvd.detail_slno ASC
                                LIMIT 1
                            `;

                            connection.query(findNextPatientQuery, [room_id || 1, pt_no || '', detail_slno || 0], (findErr, nextPatients) => {
                                let liveQuery;
                                let liveParams;

                                if (!findErr && nextPatients && nextPatients.length > 0) {
                                    const nextPt = nextPatients[0];
                                    const nextStatus = nextPt.therapy_status === 'In Session' ? 'In Session' : 'Now Calling';
                                    liveQuery = `UPDATE therapy_room_live_status 
                                        SET assignment_id = ?, 
                                            therapy_type_id = ?, 
                                            vsn_token = ?, 
                                            ptc_ptname = ?, 
                                            pt_no = ?, 
                                            em_id = ?, 
                                            room_status = ?, 
                                            edited_by = ?, 
                                            edited_date = CURRENT_TIMESTAMP 
                                        WHERE room_id = ?`;
                                    liveParams = [
                                        nextPt.assignment_id || nextPt.detail_slno || 1,
                                        nextPt.therapy_type_id,
                                        nextPt.vsn_token,
                                        nextPt.ptc_ptname || '',
                                        nextPt.pt_no || '',
                                        nextPt.em_id || 0,
                                        nextStatus,
                                        edited_by,
                                        room_id || 1
                                    ];
                                } else {
                                    // No other patient for this room: Room is Vacant, token removed from Token TV display
                                    liveQuery = `UPDATE therapy_room_live_status 
                                        SET room_status = 'Vacant', 
                                            assignment_id = 0, 
                                            vsn_token = 0, 
                                            ptc_ptname = '', 
                                            pt_no = '', 
                                            em_id = 0, 
                                            edited_by = ?, 
                                            edited_date = CURRENT_TIMESTAMP 
                                        WHERE room_id = ?`;
                                    liveParams = [edited_by, room_id || 1];
                                }

                                connection.query(liveQuery, liveParams, (errLive) => {
                                    if (errLive) {
                                        console.warn("Notice: Update therapy_room_live_status on pause warning:", errLive.message);
                                    }

                                    // 5. Update therapy_visits -> 'Pending' if not completed
                                    const q5 = `UPDATE therapy_visits SET therapy_status = 'Pending' WHERE pt_no = ? AND therapy_status != 'Completed'`;
                                    connection.query(q5, [pt_no || ''], () => { });

                                    connection.commit((cErr) => {
                                        if (cErr) return connection.rollback(() => { connection.release(); callBack(cErr); });
                                        connection.release();
                                        return callBack(null, { success: 1 });
                                    });
                                });
                            });
                        });
                    });
                });
            });
        });
    },

    completeTherapySession: (data, callBack) => {
        const {
            detail_slno,
            assignment_id,
            session_id,
            room_id,
            therapist_observation = '',
            patient_response = 'Cooperative & Engaged',
            next_visit_date = null,
            remarks = '',
            edited_by = 'therapist'
        } = data;

        pool.getConnection((err, connection) => {
            if (err) return callBack(err);
            connection.beginTransaction((transErr) => {
                if (transErr) {
                    connection.release();
                    return callBack(transErr);
                }

                // 1. Update therapy_visit_details AND therapy_assignments
                const q1 = `UPDATE therapy_visit_details SET therapy_status = 'Completed', edited_by = ?, edited_date = CURRENT_TIMESTAMP WHERE detail_slno = ?`;
                connection.query(q1, [edited_by, detail_slno || assignment_id || 0], (err1) => {
                    if (err1) return connection.rollback(() => { connection.release(); callBack(err1); });

                    const q1b = `UPDATE therapy_assignments SET therapy_status = 'Completed', edited_by = ?, edited_date = CURRENT_TIMESTAMP WHERE assignment_id = ?`;
                    connection.query(q1b, [edited_by, assignment_id || 0], () => { });

                    // 2. Update therapy_room_live_status -> Vacant
                    const q2 = `UPDATE therapy_room_live_status SET room_status = 'Vacant', edited_by = ?, edited_date = CURRENT_TIMESTAMP WHERE room_id = ?`;
                    connection.query(q2, [edited_by, room_id || 1], (err2) => {
                        if (err2) return connection.rollback(() => { connection.release(); callBack(err2); });

                        // 3. Update therapy_sessions -> Completed
                        const q3 = `UPDATE therapy_sessions 
                            SET therapy_end_time = CURRENT_TIME(), 
                                session_duration_minutes = COALESCE(TIMESTAMPDIFF(MINUTE, CONCAT(therapy_date, ' ', therapy_start_time), NOW()), 0), 
                                session_status = 'Completed', 
                                edited_by = ?, 
                                edited_date = CURRENT_TIMESTAMP 
                            WHERE (assignment_id = ? OR room_id = ?) AND session_status = 'Ongoing'`;
                        connection.query(q3, [edited_by, assignment_id || 0, room_id || 1], (err3) => {
                            if (err3) return connection.rollback(() => { connection.release(); callBack(err3); });

                            // 4. Find or use session_id & assignment_id to insert/update therapy_session_summaries
                            const findSessionQuery = `SELECT session_id, assignment_id FROM therapy_sessions WHERE (assignment_id = ? OR room_id = ?) ORDER BY session_id DESC LIMIT 1`;
                            connection.query(findSessionQuery, [assignment_id || 0, room_id || 1], (findErr, findResult) => {
                                const resolvedSessionId = session_id || (findResult && findResult.length > 0 ? findResult[0].session_id : 1);
                                const resolvedAssignmentId = assignment_id || (findResult && findResult.length > 0 ? findResult[0].assignment_id : (detail_slno || 1));
                                const formattedNextVisit = (next_visit_date && String(next_visit_date).trim() !== '') ? next_visit_date : null;

                                const checkExistQuery = `SELECT summary_id FROM therapy_session_summaries WHERE assignment_id = ? OR session_id = ? ORDER BY summary_id DESC LIMIT 1`;
                                connection.query(checkExistQuery, [resolvedAssignmentId, resolvedSessionId], (existErr, existRes) => {
                                    if (!existErr && existRes && existRes.length > 0) {
                                        const updateSummaryQuery = `UPDATE therapy_session_summaries 
                                            SET therapist_observation = ?, patient_response = ?, next_visit_date = ?, remarks = ?, edited_by = ?, edited_date = CURRENT_TIMESTAMP 
                                            WHERE summary_id = ?`;
                                        connection.query(updateSummaryQuery, [
                                            therapist_observation || 'Session completed successfully.',
                                            patient_response || 'Cooperative & Engaged',
                                            formattedNextVisit,
                                            remarks || '',
                                            edited_by,
                                            existRes[0].summary_id
                                        ], (err4) => {
                                            if (err4) {
                                                console.warn("Notice: therapy_session_summaries update notice:", err4?.message);
                                            }
                                            connection.commit((cErr) => {
                                                if (cErr) return connection.rollback(() => { connection.release(); callBack(cErr); });
                                                connection.release();
                                                return callBack(null, { success: 1 });
                                            });
                                        });
                                    } else {
                                        const insertSummaryQuery = `INSERT INTO therapy_session_summaries 
                                            (session_id, assignment_id, therapist_observation, patient_response, next_visit_date, remarks, created_by, created_date) 
                                            VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`;

                                        const summaryParams = [
                                            resolvedSessionId,
                                            resolvedAssignmentId,
                                            therapist_observation || 'Session completed successfully.',
                                            patient_response || 'Cooperative & Engaged',
                                            formattedNextVisit,
                                            remarks || '',
                                            edited_by
                                        ];

                                        connection.query(insertSummaryQuery, summaryParams, (err4) => {
                                            if (err4) {
                                                console.warn("Notice: therapy_session_summaries insertion notice:", err4?.message);
                                            }

                                            connection.commit((cErr) => {
                                                if (cErr) return connection.rollback(() => { connection.release(); callBack(cErr); });
                                                connection.release();
                                                return callBack(null, { success: 1 });
                                            });
                                        });
                                    }
                                });
                            });
                        });
                    });
                });
            });
        });
    },

    restartTherapySession: (data, callBack) => {
        const {
            detail_slno,
            assignment_id,
            room_id,
            therapy_type_id,
            vsn_token,
            ptc_ptname,
            pt_no,
            em_id,
            previous_room_id,
            edited_by = 'call_token_operator'
        } = data;

        pool.getConnection((err, connection) => {
            if (err) return callBack(err);
            connection.beginTransaction((transErr) => {
                if (transErr) {
                    connection.release();
                    return callBack(transErr);
                }

                // 1. Update therapy_assignments: Update em_id, room_id, therapy_status = 'In Session'
                const checkAssgQuery = `SELECT assignment_id FROM therapy_assignments 
                    WHERE (assignment_id = ? AND assignment_id > 0) OR (pt_no = ? AND therapy_type_id = ? AND assignment_date = CURRENT_DATE()) LIMIT 1`;

                connection.query(checkAssgQuery, [assignment_id || 0, pt_no, therapy_type_id], (checkErr, assgRows) => {
                    let assgIdToUse = assignment_id || detail_slno || 1;

                    const proceedAfterAssg = () => {
                        // 2. Update therapy_visit_details: Set em_id, room_id, therapy_status = 'In Session'
                        const q1 = `UPDATE therapy_visit_details 
                            SET em_id = ?, 
                                room_id = ?, 
                                therapy_status = 'In Session', 
                                edited_by = ?, 
                                edited_date = CURRENT_TIMESTAMP 
                            WHERE detail_slno = ? OR (pt_no = ? AND therapy_type_id = ?)`;

                        connection.query(q1, [em_id, room_id, edited_by, detail_slno || assgIdToUse, pt_no, therapy_type_id], (err1) => {
                            if (err1) return connection.rollback(() => { connection.release(); callBack(err1); });

                            // 3. Update therapy_sessions: session_status = 'Ongoing', em_id, room_id
                            const checkSessQuery = `SELECT session_id FROM therapy_sessions 
                                WHERE (assignment_id = ? OR pt_no = ?) AND therapy_date = CURRENT_DATE() 
                                ORDER BY session_id DESC LIMIT 1`;

                            connection.query(checkSessQuery, [assgIdToUse, pt_no], (sessErr, sessRows) => {
                                if (!sessErr && sessRows && sessRows.length > 0) {
                                    const sessId = sessRows[0].session_id;
                                    const updateSessQuery = `UPDATE therapy_sessions 
                                        SET em_id = ?, 
                                            room_id = ?, 
                                            session_status = 'Ongoing', 
                                            edited_by = ?, 
                                            edited_date = CURRENT_TIMESTAMP 
                                        WHERE session_id = ?`;
                                    connection.query(updateSessQuery, [em_id, room_id, edited_by, sessId], () => { });
                                } else {
                                    const insertSessQuery = `INSERT INTO therapy_sessions 
                                        (assignment_id, pt_no, vsc_slno, do_code, em_id, room_id, therapy_date, therapy_start_time, session_duration_minutes, session_status, vsn_token, created_by)
                                        VALUES (?, ?, ?, 'B001', ?, ?, CURRENT_DATE(), CURRENT_TIME(), 0, 'Ongoing', ?, ?)`;
                                    connection.query(insertSessQuery, [assgIdToUse, pt_no, `V${String(vsn_token).padStart(9, '0')}`, em_id, room_id, vsn_token || 0, edited_by], () => { });
                                }

                                // 4. Upsert therapy_room_live_status -> 'In Session' for the selected room_id
                                const checkLiveQuery = `SELECT status_id FROM therapy_room_live_status WHERE room_id = ?`;

                                connection.query(checkLiveQuery, [room_id || 1], (checkLiveErr, checkResult) => {
                                    if (checkLiveErr) return connection.rollback(() => { connection.release(); callBack(checkLiveErr); });

                                    let liveQuery;
                                    let liveParams;

                                    if (checkResult && checkResult.length > 0) {
                                        liveQuery = `UPDATE therapy_room_live_status 
                                            SET assignment_id = ?, 
                                                therapy_type_id = ?, 
                                                vsn_token = ?, 
                                                ptc_ptname = ?, 
                                                pt_no = ?, 
                                                em_id = ?, 
                                                room_status = 'In Session', 
                                                edited_by = ?, 
                                                edited_date = CURRENT_TIMESTAMP 
                                            WHERE room_id = ?`;
                                        liveParams = [assgIdToUse, therapy_type_id || 1, vsn_token || 0, ptc_ptname || '', pt_no || '', em_id || 1, edited_by, room_id || 1];
                                    } else {
                                        liveQuery = `INSERT INTO therapy_room_live_status 
                                            (assignment_id, room_id, therapy_type_id, vsn_token, ptc_ptname, pt_no, em_id, room_status, created_by, created_date) 
                                            VALUES (?, ?, ?, ?, ?, ?, ?, 'In Session', ?, CURRENT_TIMESTAMP)`;
                                        liveParams = [assgIdToUse, room_id || 1, therapy_type_id || 1, vsn_token || 0, ptc_ptname || '', pt_no || '', em_id || 1, edited_by];
                                    }

                                    connection.query(liveQuery, liveParams, (err4) => {
                                        if (err4) return connection.rollback(() => { connection.release(); callBack(err4); });

                                        // If previous room was different, vacate previous room
                                        if (previous_room_id && Number(previous_room_id) !== Number(room_id)) {
                                            const vacatePrevQuery = `UPDATE therapy_room_live_status 
                                                SET room_status = 'Vacant', assignment_id = 0, vsn_token = 0, ptc_ptname = '', pt_no = '', em_id = 0 
                                                WHERE room_id = ?`;
                                            connection.query(vacatePrevQuery, [previous_room_id], () => { });
                                        }

                                        // 5. Update therapy_visits status -> 'In Session'
                                        const q5 = `UPDATE therapy_visits SET therapy_status = 'In Session' WHERE pt_no = ?`;
                                        connection.query(q5, [pt_no], () => { });

                                        connection.commit((cErr) => {
                                            if (cErr) return connection.rollback(() => { connection.release(); callBack(cErr); });
                                            connection.release();
                                            return callBack(null, { success: 1, assignment_id: assgIdToUse });
                                        });
                                    });
                                });
                            });
                        });
                    };

                    if (!checkErr && assgRows && assgRows.length > 0) {
                        assgIdToUse = assgRows[0].assignment_id;
                        const updateAssgQuery = `UPDATE therapy_assignments 
                            SET em_id = ?, 
                                room_id = ?, 
                                therapy_status = 'In Session', 
                                edited_by = ?, 
                                edited_date = CURRENT_TIMESTAMP 
                            WHERE assignment_id = ?`;
                        connection.query(updateAssgQuery, [em_id, room_id, edited_by, assgIdToUse], () => {
                            proceedAfterAssg();
                        });
                    } else {
                        const insertAssgQuery = `INSERT INTO therapy_assignments 
                            (pt_no, vsc_slno, do_code, therapy_type_id, em_id, room_id, therapy_required, therapy_status, assignment_date, created_by)
                            VALUES (?, ?, 'B001', ?, ?, ?, 1, 'In Session', CURRENT_DATE(), ?)`;
                        connection.query(insertAssgQuery, [pt_no, `V${String(vsn_token).padStart(9, '0')}`, therapy_type_id, em_id, room_id, edited_by], (insErr, insRes) => {
                            if (!insErr && insRes?.insertId) {
                                assgIdToUse = insRes.insertId;
                            }
                            proceedAfterAssg();
                        });
                    }
                });
            });
        });
    },

    getTherapyRoomLiveStatus: (callBack) => {
        pool.query(
            `SELECT 
                ls.status_id, 
                ls.assignment_id, 
                ls.room_id, 
                ls.therapy_type_id, 
                ls.vsn_token, 
                ls.ptc_ptname, 
                ls.pt_no, 
                ls.em_id, 
                ls.room_status, 
                ls.created_date, 
                ls.created_by, 
                ls.edited_date, 
                ls.edited_by,
                tr.room_name,
                tr.room_number,
                tt.therapy_name,
                tm.therapist_name
            FROM therapy_room_live_status ls
            LEFT JOIN therapy_rooms tr ON ls.room_id = tr.room_id
            LEFT JOIN therapy_types tt ON ls.therapy_type_id = tt.therapy_type_id
            LEFT JOIN therapist_master tm ON ls.em_id = tm.em_id
            GROUP BY ls.room_id
            ORDER BY tr.room_number ASC, ls.status_id DESC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    saveClinicalAssessment: (data, callBack) => {
        const {
            assessment_id,
            assignment_id = 0,
            pt_no = 0,
            referred_by = '',
            informant = '',
            edd = null,
            chief_complaints = '',
            assessment_date = new Date().toISOString().split('T')[0],
            examiner_name = '',
            examiner_signature = '',
            created_by = 'System',
            // Medical History
            birth_weight = null,
            birth_order = 1,
            antenatal_history = '',
            natal_history = '',
            postnatal_history = '',
            past_history = '',
            family_history = '',
            // Physical & Development
            gross_motor_age = '',
            fine_motor_age = '',
            language_expressive_age = '',
            personal_social_age = '',
            developmental_milestones_json = '{}',
            weight_kg = null,
            height_cm = null,
            hc_cm = null,
            // Plan & Impressions
            assessments_json = '{}',
            other_assessments_notes = '',
            examination_findings = '',
            clinical_comments = '',
            impressions = '',
            treatment_plan = '',
            follow_up_date = null
        } = data;

        let safeFollowUpDate = null;
        if (follow_up_date) {
            const d = new Date(follow_up_date);
            if (!isNaN(d.getTime())) {
                safeFollowUpDate = d.toISOString().split('T')[0];
            }
        }

        let safeEdd = null;
        if (edd) {
            const d = new Date(edd);
            if (!isNaN(d.getTime())) {
                safeEdd = d.toISOString().split('T')[0];
            }
        }

        const targetAssessmentId = assessment_id || data?.id || null;

        const executeUpdate = (existingAssessmentId) => {
            const updateMainSql = `UPDATE therapy_initial_assessment_main 
                SET referred_by = ?, informant = ?, edd = ?, chief_complaints = ?, assessment_date = ?, examiner_name = ?, examiner_signature = ?, edited_by = ?, edited_date = NOW()
                WHERE assessment_id = ?`;

            pool.query(
                updateMainSql,
                [referred_by, informant, safeEdd, chief_complaints, assessment_date, examiner_name, examiner_signature, created_by, existingAssessmentId],
                (mainErr) => {
                    if (mainErr) {
                        console.error("Error updating therapy_initial_assessment_main:", mainErr);
                        return callBack(mainErr);
                    }

                    // Save EDD into therapy_patient table for this patient
                    if (safeEdd) {
                        if (pt_no || data.patient_id) {
                            pool.query(
                                `UPDATE therapy_patient SET edd = ? WHERE pt_no = ? OR patient_id = ?`,
                                [safeEdd, pt_no || 0, data.patient_id || '']
                            );
                        } else {
                            pool.query(
                                `UPDATE therapy_patient tp 
                                 JOIN therapy_initial_assessment_main am ON tp.pt_no = am.pt_no 
                                 SET tp.edd = ? WHERE am.assessment_id = ?`,
                                [safeEdd, existingAssessmentId]
                            );
                        }
                    }

                    // Update medical history or insert if row didn't exist
                    const updateMedSql = `UPDATE therapy_assessment_medical_history 
                        SET birth_weight = ?, birth_order = ?, antenatal_history = ?, natal_history = ?, postnatal_history = ?, past_history = ?, family_history = ?, edited_by = ?, edited_date = NOW()
                        WHERE assessment_id = ?`;
                    pool.query(
                        updateMedSql,
                        [birth_weight || null, birth_order || 1, antenatal_history, natal_history, postnatal_history, past_history, family_history, created_by, existingAssessmentId],
                        (medErr, medRes) => {
                            if (medErr) console.error("Error updating therapy_assessment_medical_history:", medErr);
                            if (medRes && medRes.affectedRows === 0) {
                                pool.query(
                                    `INSERT INTO therapy_assessment_medical_history 
                                    (assessment_id, assignment_id, birth_weight, birth_order, antenatal_history, natal_history, postnatal_history, past_history, family_history, created_by) 
                                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                    [existingAssessmentId, assignment_id || 1, birth_weight || null, birth_order || 1, antenatal_history, natal_history, postnatal_history, past_history, family_history, created_by]
                                );
                            }

                            // Update development & physical or insert if row didn't exist
                            const updateDevSql = `UPDATE therapy_assessment_development_physical 
                                SET gross_motor_age = ?, fine_motor_age = ?, language_expressive_age = ?, personal_social_age = ?, developmental_milestones_json = ?, weight_kg = ?, height_cm = ?, hc_cm = ?, edited_by = ?, edited_date = NOW()
                                WHERE assessment_id = ?`;
                            pool.query(
                                updateDevSql,
                                [
                                    gross_motor_age,
                                    fine_motor_age,
                                    language_expressive_age,
                                    personal_social_age,
                                    typeof developmental_milestones_json === 'object' ? JSON.stringify(developmental_milestones_json) : developmental_milestones_json,
                                    weight_kg || null,
                                    height_cm || null,
                                    hc_cm || null,
                                    created_by,
                                    existingAssessmentId
                                ],
                                (devErr, devRes) => {
                                    if (devErr) console.error("Error updating therapy_assessment_development_physical:", devErr);
                                    if (devRes && devRes.affectedRows === 0) {
                                        pool.query(
                                            `INSERT INTO therapy_assessment_development_physical 
                                            (assessment_id, assignment_id, gross_motor_age, fine_motor_age, language_expressive_age, personal_social_age, developmental_milestones_json, weight_kg, height_cm, hc_cm, created_by) 
                                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                            [existingAssessmentId, assignment_id || 1, gross_motor_age, fine_motor_age, language_expressive_age, personal_social_age, typeof developmental_milestones_json === 'object' ? JSON.stringify(developmental_milestones_json) : developmental_milestones_json, weight_kg || null, height_cm || null, hc_cm || null, created_by]
                                        );
                                    }

                                    // Update plan & impressions or insert if row didn't exist
                                    const updatePlanSql = `UPDATE therapy_assessment_plan_impressions 
                                        SET assessments_json = ?, other_assessments_notes = ?, examination_findings = ?, clinical_comments = ?, impressions = ?, treatment_plan = ?, follow_up_date = ?, edited_by = ?, edited_date = NOW()
                                        WHERE assessment_id = ?`;
                                    pool.query(
                                        updatePlanSql,
                                        [
                                            typeof assessments_json === 'object' ? JSON.stringify(assessments_json) : assessments_json,
                                            other_assessments_notes,
                                            examination_findings,
                                            clinical_comments,
                                            impressions,
                                            treatment_plan,
                                            safeFollowUpDate,
                                            created_by,
                                            existingAssessmentId
                                        ],
                                        (planErr, planRes) => {
                                            if (planErr) console.error("Error updating therapy_assessment_plan_impressions:", planErr);
                                            if (planRes && planRes.affectedRows === 0) {
                                                pool.query(
                                                    `INSERT INTO therapy_assessment_plan_impressions 
                                                    (assessment_id, assignment_id, assessments_json, other_assessments_notes, examination_findings, clinical_comments, impressions, treatment_plan, follow_up_date, created_by) 
                                                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                                    [existingAssessmentId, assignment_id || 1, typeof assessments_json === 'object' ? JSON.stringify(assessments_json) : assessments_json, other_assessments_notes, examination_findings, clinical_comments, impressions, treatment_plan, safeFollowUpDate, created_by]
                                                );
                                            }

                                            return callBack(null, { assessment_id: Number(existingAssessmentId), isUpdate: true });
                                        }
                                    );
                                }
                            );
                        }
                    );
                }
            );
        };

        // If targetAssessmentId is provided, UPDATE the existing assessment record in place
        if (targetAssessmentId && Number(targetAssessmentId) > 0) {
            return executeUpdate(Number(targetAssessmentId));
        }

        // Check if an initial assessment already exists for this patient and date
        pool.query(
            `SELECT assessment_id FROM therapy_initial_assessment_main WHERE pt_no = ? AND assessment_date = ?`,
            [pt_no || 0, assessment_date],
            (chkErr, chkRows) => {
                if (!chkErr && chkRows && chkRows.length > 0 && chkRows[0].assessment_id) {
                    return executeUpdate(chkRows[0].assessment_id);
                }

                // Step 1: Resolve a valid assignment_id to satisfy foreign key constraint fk_assg_am
                const findOrInsertAssignmentForPatient = (finalCallback) => {
                    pool.query(
                        `SELECT assignment_id FROM therapy_assignments WHERE pt_no = ? ORDER BY assignment_id DESC LIMIT 1`,
                        [pt_no || 0],
                        (err, res) => {
                            if (!err && res && res.length > 0) {
                                return finalCallback(null, res[0].assignment_id);
                            }
                            // Auto-insert default therapy_assignments record for this patient so foreign key passes
                            pool.query(
                                `INSERT INTO therapy_assignments 
                                (pt_no, vsc_slno, do_code, therapy_type_id, em_id, room_id, therapy_required, therapy_status, doctor_notes, assignment_date, created_by) 
                                VALUES (?, 'N/A', 'DOC1', 1, 1, 1, 1, 'In Session', 'Initial Assessment Auto-Created Assignment', CURRENT_DATE, ?)`,
                                [pt_no || 0, created_by],
                                (insErr, insRes) => {
                                    if (insErr) {
                                        console.warn("Notice auto-creating assignment warning:", insErr?.message);
                                        pool.query(`SELECT assignment_id FROM therapy_assignments ORDER BY assignment_id ASC LIMIT 1`, [], (fErr, fRes) => {
                                            if (!fErr && fRes && fRes.length > 0) {
                                                return finalCallback(null, fRes[0].assignment_id);
                                            }
                                            return finalCallback(null, 1);
                                        });
                                    } else {
                                        return finalCallback(null, insRes.insertId);
                                    }
                                }
                            );
                        }
                    );
                };

                const resolveAssignmentId = (finalCallback) => {
                    if (assignment_id && assignment_id > 0) {
                        pool.query(
                            `SELECT assignment_id FROM therapy_assignments WHERE assignment_id = ?`,
                            [assignment_id],
                            (err, res) => {
                                if (!err && res && res.length > 0) {
                                    return finalCallback(null, res[0].assignment_id);
                                }
                                findOrInsertAssignmentForPatient(finalCallback);
                            }
                        );
                    } else {
                        findOrInsertAssignmentForPatient(finalCallback);
                    }
                };

                resolveAssignmentId((resolveErr, validAssignmentId) => {
                    pool.query(
                        `INSERT INTO therapy_initial_assessment_main 
                        (assignment_id, pt_no, referred_by, informant, edd, chief_complaints, assessment_date, examiner_name, examiner_signature, created_by) 
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                            validAssignmentId,
                            pt_no || 0,
                            referred_by,
                            informant,
                            safeEdd,
                            chief_complaints,
                            assessment_date,
                            examiner_name,
                            examiner_signature,
                            created_by
                        ],
                        (error, mainResults) => {
                            if (error) {
                                console.error("Error inserting into therapy_initial_assessment_main:", error);
                                return callBack(error);
                            }

                            const assessment_id = mainResults.insertId;

                            // Save EDD into therapy_patient table for this patient
                            if (safeEdd && (pt_no || data.patient_id)) {
                                pool.query(
                                    `UPDATE therapy_patient SET edd = ? WHERE pt_no = ? OR patient_id = ?`,
                                    [safeEdd, pt_no || 0, data.patient_id || '']
                                );
                            }

                            pool.query(
                                `INSERT INTO therapy_assessment_medical_history 
                                (assessment_id, assignment_id, birth_weight, birth_order, antenatal_history, natal_history, postnatal_history, past_history, family_history, created_by) 
                                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                [
                                    assessment_id,
                                    validAssignmentId,
                                    birth_weight || null,
                                    birth_order || 1,
                                    antenatal_history,
                                    natal_history,
                                    postnatal_history,
                                    past_history,
                                    family_history,
                                    created_by
                                ],
                                (medErr) => {
                                    if (medErr) {
                                        console.error("Error inserting into therapy_assessment_medical_history:", medErr);
                                    }

                                    pool.query(
                                        `INSERT INTO therapy_assessment_development_physical 
                                        (assessment_id, assignment_id, gross_motor_age, fine_motor_age, language_expressive_age, personal_social_age, developmental_milestones_json, weight_kg, height_cm, hc_cm, created_by) 
                                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                        [
                                            assessment_id,
                                            validAssignmentId,
                                            gross_motor_age,
                                            fine_motor_age,
                                            language_expressive_age,
                                            personal_social_age,
                                            typeof developmental_milestones_json === 'object' ? JSON.stringify(developmental_milestones_json) : developmental_milestones_json,
                                            weight_kg || null,
                                            height_cm || null,
                                            hc_cm || null,
                                            created_by
                                        ],
                                        (devErr) => {
                                            if (devErr) {
                                                console.error("Error inserting into therapy_assessment_development_physical:", devErr);
                                            }

                                            pool.query(
                                                `INSERT INTO therapy_assessment_plan_impressions 
                                                (assessment_id, assignment_id, assessments_json, other_assessments_notes, examination_findings, clinical_comments, impressions, treatment_plan, follow_up_date, created_by) 
                                                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                                [
                                                    assessment_id,
                                                    validAssignmentId,
                                                    typeof assessments_json === 'object' ? JSON.stringify(assessments_json) : assessments_json,
                                                    other_assessments_notes,
                                                    examination_findings,
                                                    clinical_comments,
                                                    impressions,
                                                    treatment_plan,
                                                    safeFollowUpDate,
                                                    created_by
                                                ],
                                                (planErr) => {
                                                    if (planErr) {
                                                        console.error("Error inserting into therapy_assessment_plan_impressions:", planErr);
                                                    }
                                                    return callBack(null, { assessment_id, mainResults });
                                                }
                                            );
                                        }
                                    );
                                }
                            );
                        }
                    );
                });
            }
        );
    },

    getClinicalAssessmentsByDate: (fromDate, toDate, callBack) => {
        let sql = `SELECT 
            m.assessment_id, 
            m.assignment_id, 
            m.pt_no, 
            m.referred_by, 
            m.informant, 
            m.chief_complaints, 
            m.assessment_date, 
            m.examiner_name, 
            m.examiner_signature, 
            m.created_date AS main_created_date, 
            m.created_by AS main_created_by,
            mh.history_id, 
            mh.birth_weight, 
            mh.birth_order, 
            mh.antenatal_history, 
            mh.natal_history, 
            mh.postnatal_history, 
            mh.past_history, 
            mh.family_history,
            dp.dev_phys_id, 
            dp.gross_motor_age, 
            dp.fine_motor_age, 
            dp.language_expressive_age, 
            dp.personal_social_age, 
            dp.developmental_milestones_json, 
            dp.weight_kg, 
            dp.height_cm, 
            dp.hc_cm,
            pi.plan_id, 
            pi.assessments_json, 
            pi.other_assessments_notes, 
            pi.examination_findings, 
            pi.clinical_comments, 
            pi.impressions, 
            pi.treatment_plan, 
            pi.follow_up_date,
            tp.patient_id, 
            tp.ptc_ptname, 
            tp.ptd_dob, 
            tp.ptn_yearage, 
            tp.ptn_monthage, 
            tp.ptn_dayage, 
            tp.ptc_sex, 
            tp.ptc_mobile,
            COALESCE(tp.edd, m.edd) AS edd,
            tp.edd AS patient_edd,
            m.edd AS initial_edd,
            tp.pt_no AS patient_mrd_no
        FROM therapy_initial_assessment_main m
        LEFT JOIN therapy_assessment_medical_history mh ON m.assessment_id = mh.assessment_id
        LEFT JOIN therapy_assessment_development_physical dp ON m.assessment_id = dp.assessment_id
        LEFT JOIN therapy_assessment_plan_impressions pi ON m.assessment_id = pi.assessment_id
        LEFT JOIN therapy_patient tp ON (
            CAST(m.pt_no AS CHAR) = CAST(tp.pt_no AS CHAR)
            OR CAST(m.pt_no AS CHAR) = CAST(tp.patient_id AS CHAR)
            OR tp.pt_no LIKE CONCAT('%', m.pt_no)
            OR m.pt_no LIKE CONCAT('%', tp.pt_no)
        )`;

        const params = [];
        if (fromDate && toDate) {
            sql += ` WHERE (m.assessment_date BETWEEN ? AND ? OR DATE(m.created_date) BETWEEN ? AND ?)`;
            params.push(fromDate, toDate, fromDate, toDate);
        } else if (fromDate) {
            sql += ` WHERE (m.assessment_date = ? OR DATE(m.created_date) = ?)`;
            params.push(fromDate, fromDate);
        }

        sql += ` ORDER BY m.assessment_id DESC`;

        pool.query(sql, params, (error, results) => {
            if (error) {
                return callBack(error);
            }
            return callBack(null, results);
        });
    },

    saveDevAssessment: (data, callBack) => {
        const {
            assignment_id,
            pt_no,
            mrdNo,
            referred_by,
            referredBy,
            informant,
            edd,
            assessment_date,
            date,
            assessment_time,
            time,
            examiner_name,
            examinerName,
            presenting_complaints,
            presentingComplaints,
            selected_complaints_json,
            selectedComplaints,
            inattention_flag,
            inattention,
            speech_regression_flag,
            speechRegression,
            screen_time_flag,
            screenTime,
            family_history,
            familyHistory,
            medical_history,
            medicalHistory,
            birth_history,
            birthHistory,
            developmental_history,
            developmentalHistory,
            gross_motor_age,
            fine_motor_age,
            language_expressive_age,
            tdsc_result,
            tdscResult,
            tdsc_notes,
            tdscNotes,
            lest_result,
            lestResult,
            lest_notes,
            lestNotes,
            ddst_result,
            ddstResult,
            ddst_notes,
            ddstNotes,
            vsms_result,
            vsmsResult,
            vsms_notes,
            vsmsNotes,
            tabc_result,
            tabcResult,
            tabc_notes,
            tabcNotes,
            mchat_result,
            mchatResult,
            mchat_notes,
            mchatNotes,
            others_result,
            othersResult,
            others_notes,
            othersNotes,
            weight_kg,
            weight,
            height_length_cm,
            heightLength,
            head_circumference_cm,
            headCircumference,
            cdc_grading,
            cdcGrading,
            at_angles,
            atAngles,
            comments,
            created_by = 'System'
        } = data;

        const validAssignmentId = assignment_id || 1;
        const validPtNo = String(pt_no || mrdNo || '').trim();
        const validRefBy = referred_by || referredBy || '';
        const validInformant = informant || '';
        const validEdd = edd ? new Date(edd).toISOString().split('T')[0] : null;
        const validAssDate = assessment_date || date || new Date().toISOString().split('T')[0];
        const validAssTime = assessment_time || time || '';
        const validExaminer = examiner_name || examinerName || '';

        const targetDevId = data.dev_id || data.id || null;

        const executeUpdate = (existingDevId) => {
            const compText = presenting_complaints || presentingComplaints || '';
            const compSel = selected_complaints_json || selectedComplaints ? JSON.stringify(selected_complaints_json || selectedComplaints) : '[]';
            const inatt = inattention_flag !== undefined ? (inattention_flag ? 1 : 0) : (inattention ? 1 : 0);
            const speechReg = speech_regression_flag !== undefined ? (speech_regression_flag ? 1 : 0) : (speechRegression ? 1 : 0);
            const screenTm = screen_time_flag !== undefined ? (screen_time_flag ? 1 : 0) : (screenTime ? 1 : 0);
            const famHist = family_history || familyHistory || '';
            const medHist = medical_history || medicalHistory || '';
            const birthHist = birth_history || birthHistory || '';
            const devHist = developmental_history || developmentalHistory || '';

            pool.query(
                `UPDATE therapy_dev_assessment_main 
                SET referred_by = ?, informant = ?, edd = ?, assessment_time = ?, examiner_name = ?, edited_by = ?, edited_date = NOW() 
                WHERE dev_id = ?`,
                [validRefBy, validInformant, validEdd, validAssTime, validExaminer, created_by, existingDevId],
                (mainErr) => {
                    if (mainErr) console.error("Error updating therapy_dev_assessment_main:", mainErr);

                    if (validEdd && validPtNo) {
                        pool.query(`UPDATE therapy_patient SET edd = ? WHERE pt_no = ? OR patient_id = ?`, [validEdd, validPtNo, validPtNo]);
                    }

                    pool.query(
                        `UPDATE therapy_dev_assessment_complaints 
                        SET presenting_complaints = ?, selected_complaints_json = ?, inattention_flag = ?, speech_regression_flag = ?, screen_time_flag = ?, family_history = ?, medical_history = ?, edited_by = ?, edited_date = NOW() 
                        WHERE dev_id = ?`,
                        [compText, compSel, inatt, speechReg, screenTm, famHist, medHist, created_by, existingDevId],
                        (cErr, cRes) => {
                            if (cRes && cRes.affectedRows === 0) {
                                pool.query(
                                    `INSERT INTO therapy_dev_assessment_complaints (assignment_id, dev_id, presenting_complaints, selected_complaints_json, inattention_flag, speech_regression_flag, screen_time_flag, family_history, medical_history, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                    [validAssignmentId, existingDevId, compText, compSel, inatt, speechReg, screenTm, famHist, medHist, created_by]
                                );
                            }

                            pool.query(
                                `UPDATE therapy_dev_assessment_history_birth 
                                SET birth_history = ?, developmental_history = ?, gross_motor_age = ?, fine_motor_age = ?, language_expressive_age = ?, edited_by = ?, edited_date = NOW() 
                                WHERE dev_id = ?`,
                                [birthHist, devHist, gross_motor_age || 'Normal', fine_motor_age || 'Normal', language_expressive_age || 'Normal', created_by, existingDevId],
                                (hbErr, hbRes) => {
                                    if (hbRes && hbRes.affectedRows === 0) {
                                        pool.query(
                                            `INSERT INTO therapy_dev_assessment_history_birth (dev_id, assignment_id, birth_history, developmental_history, gross_motor_age, fine_motor_age, language_expressive_age, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                                            [existingDevId, validAssignmentId, birthHist, devHist, gross_motor_age || 'Normal', fine_motor_age || 'Normal', language_expressive_age || 'Normal', created_by]
                                        );
                                    }

                                    pool.query(
                                        `UPDATE therapy_dev_assessment_matrices 
                                        SET tdsc_result = ?, tdsc_notes = ?, lest_result = ?, lest_notes = ?, ddst_result = ?, ddst_notes = ?, vsms_result = ?, edited_by = ?, edited_date = NOW() 
                                        WHERE dev_id = ?`,
                                        [tdsc_result || tdscResult || '', tdsc_notes || tdscNotes || '', lest_result || lestResult || '', lest_notes || lestNotes || '', ddst_result || ddstResult || '', ddst_notes || ddstNotes || '', vsms_result || vsmsResult || '', created_by, existingDevId],
                                        (mErr, mRes) => {
                                            if (mRes && mRes.affectedRows === 0) {
                                                pool.query(
                                                    `INSERT INTO therapy_dev_assessment_matrices (dev_id, assignment_id, tdsc_result, tdsc_notes, lest_result, lest_notes, ddst_result, ddst_notes, vsms_result, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                                    [existingDevId, validAssignmentId, tdsc_result || tdscResult || '', tdsc_notes || tdscNotes || '', lest_result || lestResult || '', lest_notes || lestNotes || '', ddst_result || ddstResult || '', ddst_notes || ddstNotes || '', vsms_result || vsmsResult || '', created_by]
                                                );
                                            }

                                            pool.query(
                                                `UPDATE therapy_dev_assessment_matrices_extra 
                                                SET vsms_notes = ?, tabc_result = ?, tabc_notes = ?, mchat_result = ?, mchat_notes = ?, others_result = ?, others_notes = ?, edited_by = ?, edited_date = NOW() 
                                                WHERE dev_id = ?`,
                                                [vsms_notes || vsmsNotes || '', tabc_result || tabcResult || '', tabc_notes || tabcNotes || '', mchat_result || mchatResult || '', mchat_notes || mchatNotes || '', others_result || othersResult || '', others_notes || othersNotes || '', created_by, existingDevId],
                                                (meErr, meRes) => {
                                                    if (meRes && meRes.affectedRows === 0) {
                                                        pool.query(
                                                            `INSERT INTO therapy_dev_assessment_matrices_extra (dev_id, assignment_id, vsms_notes, tabc_result, tabc_notes, mchat_result, mchat_notes, others_result, others_notes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                                            [existingDevId, validAssignmentId, vsms_notes || vsmsNotes || '', tabc_result || tabcResult || '', tabc_notes || tabcNotes || '', mchat_result || mchatResult || '', mchat_notes || mchatNotes || '', others_result || othersResult || '', others_notes || othersNotes || '', created_by]
                                                        );
                                                    }

                                                    pool.query(
                                                        `UPDATE therapy_dev_assessment_growth_plan 
                                                        SET weight_kg = ?, height_length_cm = ?, head_circumference_cm = ?, cdc_grading = ?, at_angles = ?, comments = ?, edited_by = ?, edited_date = NOW() 
                                                        WHERE dev_id = ?`,
                                                        [weight_kg || weight || null, height_length_cm || heightLength || null, head_circumference_cm || headCircumference || null, cdc_grading || cdcGrading || '', at_angles || atAngles || '', comments || '', created_by, existingDevId],
                                                        (gpErr, gpRes) => {
                                                            if (gpRes && gpRes.affectedRows === 0) {
                                                                pool.query(
                                                                    `INSERT INTO therapy_dev_assessment_growth_plan (dev_id, assignment_id, weight_kg, height_length_cm, head_circumference_cm, cdc_grading, at_angles, comments, assessment_date, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                                                    [existingDevId, validAssignmentId, weight_kg || weight || null, height_length_cm || heightLength || null, head_circumference_cm || headCircumference || null, cdc_grading || cdcGrading || '', at_angles || atAngles || '', comments || '', validAssDate, created_by]
                                                                );
                                                            }

                                                            return callBack(null, { dev_id: Number(existingDevId), isUpdate: true, message: "Dev Assessment updated successfully" });
                                                        }
                                                    );
                                                }
                                            );
                                        }
                                    );
                                }
                            );
                        }
                    );
                }
            );
        };

        if (targetDevId && Number(targetDevId) > 0) {
            return executeUpdate(Number(targetDevId));
        }

        pool.query(
            `SELECT dev_id FROM therapy_dev_assessment_main WHERE pt_no = ? AND assessment_date = ?`,
            [validPtNo, validAssDate],
            (chkErr, chkRows) => {
                if (!chkErr && chkRows && chkRows.length > 0 && chkRows[0].dev_id) {
                    return executeUpdate(chkRows[0].dev_id);
                }

                pool.query(
                    `INSERT INTO therapy_dev_assessment_main 
                    (assignment_id, pt_no, referred_by, informant, edd, assessment_date, assessment_time, examiner_name, created_by) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [validAssignmentId, validPtNo, validRefBy, validInformant, validEdd, validAssDate, validAssTime, validExaminer, created_by],
                    (error, mainResults) => {
                        if (error) {
                            console.error("Error inserting into therapy_dev_assessment_main:", error);
                            return callBack(error);
                        }

                        const dev_id = mainResults.insertId;

                        if (validEdd && validPtNo) {
                            pool.query(`UPDATE therapy_patient SET edd = ? WHERE pt_no = ? OR patient_id = ?`, [validEdd, validPtNo, validPtNo]);
                        }

                        const compText = presenting_complaints || presentingComplaints || '';
                        const compSel = selected_complaints_json || selectedComplaints ? JSON.stringify(selected_complaints_json || selectedComplaints) : '[]';
                        const inatt = inattention_flag !== undefined ? (inattention_flag ? 1 : 0) : (inattention ? 1 : 0);
                        const speechReg = speech_regression_flag !== undefined ? (speech_regression_flag ? 1 : 0) : (speechRegression ? 1 : 0);
                        const screenTm = screen_time_flag !== undefined ? (screen_time_flag ? 1 : 0) : (screenTime ? 1 : 0);
                        const famHist = family_history || familyHistory || '';
                        const medHist = medical_history || medicalHistory || '';

                        pool.query(
                            `INSERT INTO therapy_dev_assessment_complaints 
                            (assignment_id, dev_id, presenting_complaints, selected_complaints_json, inattention_flag, speech_regression_flag, screen_time_flag, family_history, medical_history, created_by) 
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                            [validAssignmentId, dev_id, compText, compSel, inatt, speechReg, screenTm, famHist, medHist, created_by],
                            (compErr) => {
                                if (compErr) console.error("Error inserting into therapy_dev_assessment_complaints:", compErr);

                                const birthHist = birth_history || birthHistory || '';
                                const devHist = developmental_history || developmentalHistory || '';

                                pool.query(
                                    `INSERT INTO therapy_dev_assessment_history_birth 
                                    (dev_id, assignment_id, birth_history, developmental_history, gross_motor_age, fine_motor_age, language_expressive_age, created_by) 
                                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                                    [dev_id, validAssignmentId, birthHist, devHist, gross_motor_age || 'Normal', fine_motor_age || 'Normal', language_expressive_age || 'Normal', created_by],
                                    (hbErr) => {
                                        if (hbErr) console.error("Error inserting into therapy_dev_assessment_history_birth:", hbErr);

                                        pool.query(
                                            `INSERT INTO therapy_dev_assessment_matrices 
                                            (dev_id, assignment_id, tdsc_result, tdsc_notes, lest_result, lest_notes, ddst_result, ddst_notes, vsms_result, created_by) 
                                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                            [
                                                dev_id,
                                                validAssignmentId,
                                                tdsc_result || tdscResult || '',
                                                tdsc_notes || tdscNotes || '',
                                                lest_result || lestResult || '',
                                                lest_notes || lestNotes || '',
                                                ddst_result || ddstResult || '',
                                                ddst_notes || ddstNotes || '',
                                                vsms_result || vsmsResult || '',
                                                created_by
                                            ],
                                            (matErr) => {
                                                if (matErr) console.error("Error inserting into therapy_dev_assessment_matrices:", matErr);

                                                pool.query(
                                                    `INSERT INTO therapy_dev_assessment_matrices_extra 
                                                    (dev_id, assignment_id, vsms_notes, tabc_result, tabc_notes, mchat_result, mchat_notes, others_result, others_notes, created_by) 
                                                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                                    [
                                                        dev_id,
                                                        validAssignmentId,
                                                        vsms_notes || vsmsNotes || '',
                                                        tabc_result || tabcResult || '',
                                                        tabc_notes || tabcNotes || '',
                                                        mchat_result || mchatResult || '',
                                                        mchat_notes || mchatNotes || '',
                                                        others_result || othersResult || '',
                                                        others_notes || othersNotes || '',
                                                        created_by
                                                    ],
                                                    (mateErr) => {
                                                        if (mateErr) console.error("Error inserting into therapy_dev_assessment_matrices_extra:", mateErr);

                                                        pool.query(
                                                            `INSERT INTO therapy_dev_assessment_growth_plan 
                                                            (dev_id, assignment_id, weight_kg, height_length_cm, head_circumference_cm, cdc_grading, at_angles, comments, assessment_date, created_by) 
                                                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                                                            [
                                                                dev_id,
                                                                validAssignmentId,
                                                                weight_kg || weight || null,
                                                                height_length_cm || heightLength || null,
                                                                head_circumference_cm || headCircumference || null,
                                                                cdc_grading || cdcGrading || '',
                                                                at_angles || atAngles || '',
                                                                comments || '',
                                                                validAssDate,
                                                                created_by
                                                            ],
                                                            (gpErr) => {
                                                                if (gpErr) console.error("Error inserting into therapy_dev_assessment_growth_plan:", gpErr);

                                                                return callBack(null, { dev_id, mainResults });
                                                            }
                                                        );
                                                    }
                                                );
                                            }
                                        );
                                    }
                                );
                            }
                        );
                    }
                );
            }
        );
    },

    getDevAssessmentsByDate: (fromDate, toDate, callBack) => {
        let sql = `SELECT 
            main.dev_id,
            main.assignment_id,
            main.pt_no,
            main.referred_by,
            main.informant,
            COALESCE(tp.edd, main.edd) AS edd,
            tp.edd AS patient_edd,
            main.edd AS dev_edd,
            main.assessment_date,
            main.assessment_time,
            main.examiner_name,
            main.created_date AS main_created_date,
            main.created_by AS main_created_by,
            comp.complaints_id,
            comp.presenting_complaints,
            comp.selected_complaints_json,
            comp.inattention_flag,
            comp.speech_regression_flag,
            comp.screen_time_flag,
            comp.family_history,
            comp.medical_history,
            hb.history_id,
            hb.birth_history,
            hb.developmental_history,
            hb.gross_motor_age,
            hb.fine_motor_age,
            hb.language_expressive_age,
            mat.matrix_id,
            mat.tdsc_result,
            mat.tdsc_notes,
            mat.lest_result,
            mat.lest_notes,
            mat.ddst_result,
            mat.ddst_notes,
            mat.vsms_result,
            mate.matrix_extra_id,
            mate.vsms_notes,
            mate.tabc_result,
            mate.tabc_notes,
            mate.mchat_result,
            mate.mchat_notes,
            mate.others_result,
            mate.others_notes,
            gp.growth_plan_id,
            gp.weight_kg,
            gp.height_length_cm,
            gp.head_circumference_cm,
            gp.cdc_grading,
            gp.at_angles,
            gp.comments,
            tp.patient_id,
            tp.ptc_ptname,
            tp.ptd_dob,
            tp.ptn_yearage,
            tp.ptn_monthage,
            tp.ptn_dayage,
            tp.ptc_sex,
            tp.ptc_mobile,
            tp.edd,
            tp.pt_no AS patient_mrd_no
        FROM therapy_dev_assessment_main main
        LEFT JOIN therapy_dev_assessment_complaints comp ON main.dev_id = comp.dev_id
        LEFT JOIN therapy_dev_assessment_history_birth hb ON main.dev_id = hb.dev_id
        LEFT JOIN therapy_dev_assessment_matrices mat ON main.dev_id = mat.dev_id
        LEFT JOIN therapy_dev_assessment_matrices_extra mate ON main.dev_id = mate.dev_id
        LEFT JOIN therapy_dev_assessment_growth_plan gp ON main.dev_id = gp.dev_id
        LEFT JOIN therapy_patient tp ON (
            CAST(main.pt_no AS CHAR) = CAST(tp.pt_no AS CHAR)
            OR CAST(main.pt_no AS CHAR) = CAST(tp.patient_id AS CHAR)
            OR tp.pt_no LIKE CONCAT('%', main.pt_no)
            OR main.pt_no LIKE CONCAT('%', tp.pt_no)
        )`;

        const params = [];
        if (fromDate && toDate) {
            sql += ` WHERE (main.assessment_date BETWEEN ? AND ? OR DATE(main.created_date) BETWEEN ? AND ?)`;
            params.push(fromDate, toDate, fromDate, toDate);
        } else if (fromDate) {
            sql += ` WHERE (main.assessment_date = ? OR DATE(main.created_date) = ?)`;
            params.push(fromDate, fromDate);
        }

        sql += ` ORDER BY main.dev_id DESC`;

        pool.query(sql, params, (error, results) => {
            if (error) {
                return callBack(error);
            }
            return callBack(null, results);
        });
    },

    saveLestAssessment: (data, callBack) => {
        const {
            assignment_id,
            assignmentId,
            pt_no,
            mrdNo,
            chronological_age_months,
            ageMonths,
            language_age_months,
            quest_submodslno,
            questSubmodSlno,
            scores,
            language_delay_flag = 0,
            interpretation,
            testResult,
            remarks,
            assessed_by,
            examinerName,
            examiner_signature,
            signature,
            assessment_date,
            date,
            created_by,
            questionDetails
        } = data;

        // Calculate numeric integer score (count of passed items if object passed)
        let finalScoreInt = 0;
        if (typeof scores === 'number') {
            finalScoreInt = scores;
        } else if (typeof scores === 'string' && !isNaN(scores)) {
            finalScoreInt = parseInt(scores, 10) || 0;
        } else if (scores && typeof scores === 'object') {
            const vals = Object.values(scores);
            finalScoreInt = vals.filter(v => v === 'P' || v === 1 || v === '1').length;
        }

        const resolvedPtNo = pt_no || mrdNo || null;
        const resolvedSubmodSlno = quest_submodslno || questSubmodSlno || 0;
        const resolvedChronoAge = chronological_age_months || ageMonths || 0;
        const resolvedLangAge = language_age_months || ageMonths || 0;
        const resolvedInterpretation = interpretation || testResult || '';
        const resolvedAssessedBy = assessed_by || examinerName || '';
        const resolvedSignature = examiner_signature || signature || '';
        const resolvedAssDate = (assessment_date || date) ? (assessment_date || date) : new Date().toISOString().split('T')[0];

        const targetLestId = data.lest_id || data.id || null;
        const checkSql = targetLestId
            ? `SELECT lest_id FROM therapy_lest_scale WHERE lest_id = ?`
            : `SELECT lest_id FROM therapy_lest_scale WHERE pt_no = ? AND assessment_date = ?`;
        const checkParams = targetLestId ? [targetLestId] : [resolvedPtNo, resolvedAssDate];

        pool.query(checkSql, checkParams, (chkErr, chkRows) => {
            if (!chkErr && chkRows && chkRows.length > 0 && chkRows[0].lest_id) {
                const existingId = chkRows[0].lest_id;
                const updateSql = `UPDATE therapy_lest_scale 
                    SET chronological_age_months = ?, language_age_months = ?, quest_submodslno = ?, scores = ?, language_delay_flag = ?, interpretation = ?, remarks = ?, assessed_by = ?, examiner_signature = ?, edited_date = NOW(), edited_by = ?
                    WHERE lest_id = ?`;
                pool.query(updateSql, [
                    Number(resolvedChronoAge) || 0,
                    Number(resolvedLangAge) || 0,
                    Number(resolvedSubmodSlno) || 0,
                    finalScoreInt,
                    Number(language_delay_flag) || 0,
                    resolvedInterpretation,
                    remarks || '',
                    resolvedAssessedBy,
                    resolvedSignature,
                    created_by || '1',
                    existingId
                ], (uErr) => {
                    if (uErr) return callBack(uErr);
                    if (Array.isArray(questionDetails) && questionDetails.length > 0) {
                        pool.query(`DELETE FROM therapy_lest_details WHERE lest_id = ?`, [existingId], () => {
                            const detailRows = questionDetails.map(item => [
                                existingId,
                                resolvedPtNo,
                                item.quest_slno || item.id,
                                item.quest_submodslno || resolvedSubmodSlno,
                                item.scores !== undefined ? Number(item.scores) : (item.score !== undefined ? Number(item.score) : 0),
                                item.delay_reason || item.reason || item.delay_remarks || item.remarks || null,
                                created_by || '1'
                            ]);
                            const detailSql = `INSERT INTO therapy_lest_details 
                                (lest_id, pt_no, quest_slno, quest_submodslno, scores, delay_reason, created_by) 
                                VALUES ?`;
                            pool.query(detailSql, [detailRows], () => {
                                return callBack(null, { lest_id: existingId, isUpdate: true });
                            });
                        });
                    } else {
                        return callBack(null, { lest_id: existingId, isUpdate: true });
                    }
                });
                return;
            }

            const doInsert = (finalAssignmentId) => {
                const sql = `INSERT INTO therapy_lest_scale 
                    (assignment_id, pt_no, chronological_age_months, language_age_months, quest_submodslno, scores, language_delay_flag, interpretation, remarks, assessed_by, examiner_signature, assessment_date, created_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

                pool.query(
                    sql,
                    [
                        finalAssignmentId || null,
                        resolvedPtNo,
                        Number(resolvedChronoAge) || 0,
                        Number(resolvedLangAge) || 0,
                        Number(resolvedSubmodSlno) || 0,
                        finalScoreInt,
                        Number(language_delay_flag) || 0,
                        resolvedInterpretation,
                        remarks || '',
                        resolvedAssessedBy,
                        resolvedSignature,
                        resolvedAssDate,
                        created_by || '1'
                    ],
                    (error, results) => {
                        if (error) {
                            console.error("Error inserting into therapy_lest_scale:", error);
                            return callBack(error);
                        }
                        const lestId = results.insertId;

                        if (Array.isArray(questionDetails) && questionDetails.length > 0) {
                            const detailRows = questionDetails.map(item => [
                                lestId,
                                resolvedPtNo,
                                item.quest_slno || item.id,
                                item.quest_submodslno || resolvedSubmodSlno,
                                item.scores !== undefined ? Number(item.scores) : (item.score !== undefined ? Number(item.score) : 0),
                                item.delay_reason || item.reason || item.delay_remarks || item.remarks || null,
                                created_by || '1'
                            ]);

                            const detailSql = `INSERT INTO therapy_lest_details 
                                (lest_id, pt_no, quest_slno, quest_submodslno, scores, delay_reason, created_by) 
                                VALUES ?`;
                            pool.query(detailSql, [detailRows], (dErr) => {
                                if (dErr) {
                                    console.error("Error inserting into therapy_lest_details:", dErr);
                                }
                                return callBack(null, { lest_id: lestId, assignment_id: finalAssignmentId });
                            });
                        } else {
                            return callBack(null, { lest_id: lestId, assignment_id: finalAssignmentId });
                        }
                    }
                );
            };

            const directAssignmentId = assignment_id || assignmentId;
            if (directAssignmentId) {
                doInsert(directAssignmentId);
            } else if (resolvedPtNo) {
                // Lookup latest assignment_id for this patient from therapy_assignments
                const qAssign = `
                    SELECT assignment_id FROM therapy_assignments 
                    WHERE pt_no = ? OR vsc_slno = ?
                    ORDER BY assignment_id DESC LIMIT 1`;
                pool.query(qAssign, [resolvedPtNo, resolvedPtNo], (err, res) => {
                    if (!err && res && res.length > 0 && res[0].assignment_id) {
                        doInsert(res[0].assignment_id);
                    } else {
                        doInsert(null);
                    }
                });
            } else {
                doInsert(null);
            }
        });
    },

    getLestAssessmentsByDate: (fromDate, toDate, callBack) => {
        let sql = `SELECT 
            l.lest_id,
            l.assignment_id,
            l.pt_no,
            l.chronological_age_months,
            l.language_age_months,
            l.quest_submodslno,
            l.scores,
            l.language_delay_flag,
            l.interpretation,
            l.remarks,
            l.assessed_by,
            l.examiner_signature,
            l.assessment_date,
            l.created_date,
            l.created_by,
            tp.patient_id,
            tp.ptc_ptname,
            tp.pt_no AS mrd_no,
            tp.ptd_dob,
            tp.edd,
            tp.ptc_sex
        FROM therapy_lest_scale l
        LEFT JOIN therapy_patient tp ON (
            CAST(l.pt_no AS CHAR) = CAST(tp.pt_no AS CHAR)
            OR CAST(l.pt_no AS CHAR) = CAST(tp.patient_id AS CHAR)
            OR tp.pt_no LIKE CONCAT('%', l.pt_no)
            OR l.pt_no LIKE CONCAT('%', tp.pt_no)
        )`;

        const params = [];
        if (fromDate && toDate) {
            sql += ` WHERE (l.assessment_date BETWEEN ? AND ? OR DATE(l.created_date) BETWEEN ? AND ?)`;
            params.push(fromDate, toDate, fromDate, toDate);
        } else if (fromDate) {
            sql += ` WHERE (l.assessment_date = ? OR DATE(l.created_date) = ?)`;
            params.push(fromDate, fromDate);
        }

        sql += ` ORDER BY l.lest_id DESC`;

        pool.query(sql, params, (error, mainResults) => {
            if (error) {
                return callBack(error);
            }
            if (!mainResults || mainResults.length === 0) {
                return callBack(null, []);
            }

            const lestIds = mainResults.map(r => r.lest_id);
            const detailSql = `
                SELECT d.lest_dlt_slno, d.lest_id, d.pt_no, d.quest_slno, d.quest_submodslno, d.scores, d.delay_reason, d.delay_reason AS remarks, q.quest_desc
                FROM therapy_lest_details d
                LEFT JOIN therapy_question_master q ON d.quest_slno = q.quest_slno
                WHERE d.lest_id IN (?)`;

            pool.query(detailSql, [lestIds], (dErr, detailResults) => {
                if (dErr) {
                    console.warn("Notice: Fetching therapy_lest_details warning:", dErr?.message);
                    return callBack(null, mainResults);
                }

                // Group question details by lest_id
                const detailsMap = {};
                (detailResults || []).forEach(dt => {
                    if (!detailsMap[dt.lest_id]) detailsMap[dt.lest_id] = [];
                    detailsMap[dt.lest_id].push(dt);
                });

                const formattedResults = mainResults.map(r => ({
                    ...r,
                    details: detailsMap[r.lest_id] || []
                }));

                return callBack(null, formattedResults);
            });
        });
    },

    getAssignedPatientsByDate: (date, callBack) => {
        const queryDate = date || new Date().toISOString().split('T')[0];
        const sql = `
            SELECT 
                ta.assignment_id,
                ta.pt_no,
                tp.ptc_ptname,
                tp.ptd_dob,
                tp.edd,
                tp.ptn_yearage,
                tp.ptn_monthage,
                tp.ptn_dayage,
                tp.ptc_sex
            FROM therapy_assignments ta
            INNER JOIN therapy_patient tp ON (
                CAST(ta.pt_no AS CHAR) = CAST(tp.pt_no AS CHAR)
                OR CAST(ta.pt_no AS CHAR) = CAST(tp.patient_id AS CHAR)
                OR tp.pt_no LIKE CONCAT('%', ta.pt_no)
                OR ta.pt_no LIKE CONCAT('%', tp.pt_no)
            )
            WHERE DATE(ta.assignment_date) = ?
            ORDER BY ta.assignment_id DESC`;

        pool.query(sql, [queryDate], (error, results) => {
            if (error) {
                console.error("Error fetching assigned patients by date:", error);
                return callBack(error);
            }
            return callBack(null, results || []);
        });
    },

    saveTdscAssessment: (data, callBack) => {
        const {
            assignment_id,
            assignmentId,
            pt_no,
            mrdNo,
            age_in_months,
            ageMonths,
            quest_submodslno,
            questSubmodSlno,
            scores,
            totalScore,
            tdsc_result,
            testResult,
            remarks,
            assessed_by,
            examinerName,
            assessment_date,
            date,
            created_by,
            questionDetails
        } = data;

        let finalScoreInt = 0;
        if (typeof scores === 'number') {
            finalScoreInt = scores;
        } else if (typeof totalScore === 'number') {
            finalScoreInt = totalScore;
        } else if (typeof scores === 'object' && scores !== null) {
            finalScoreInt = Object.values(scores).filter(val => val === 'P' || val === 1).length;
        }

        const resolvedPtNo = pt_no || mrdNo || null;
        const resolvedSubmodSlno = quest_submodslno || questSubmodSlno || 0;
        const resolvedAgeMonths = age_in_months || ageMonths || 0;
        const resolvedResult = tdsc_result || testResult || '';
        const resolvedAssessedBy = assessed_by || examinerName || '';
        const resolvedAssDate = (assessment_date || date) ? (assessment_date || date) : new Date().toISOString().split('T')[0];

        const targetTdscId = data.tdsc_id || data.id || null;
        const checkSql = targetTdscId
            ? `SELECT tdsc_id FROM therapy_tdsc_scale WHERE tdsc_id = ?`
            : `SELECT tdsc_id FROM therapy_tdsc_scale WHERE pt_no = ? AND assessment_date = ?`;
        const checkParams = targetTdscId ? [targetTdscId] : [resolvedPtNo, resolvedAssDate];

        pool.query(checkSql, checkParams, (chkErr, chkRows) => {
            if (!chkErr && chkRows && chkRows.length > 0 && chkRows[0].tdsc_id) {
                const existingId = chkRows[0].tdsc_id;
                const updateSql = `UPDATE therapy_tdsc_scale 
                    SET age_in_months = ?, quest_submodslno = ?, scores = ?, tdsc_result = ?, remarks = ?, assessed_by = ?, edited_date = NOW(), edited_by = ?
                    WHERE tdsc_id = ?`;
                pool.query(updateSql, [
                    Number(resolvedAgeMonths) || 0,
                    Number(resolvedSubmodSlno) || 0,
                    finalScoreInt,
                    resolvedResult,
                    remarks || '',
                    resolvedAssessedBy,
                    created_by || '1',
                    existingId
                ], (uErr) => {
                    if (uErr) return callBack(uErr);
                    if (Array.isArray(questionDetails) && questionDetails.length > 0) {
                        pool.query(`DELETE FROM therapy_tdsc_details WHERE tdsc_id = ?`, [existingId], () => {
                            const detailRows = questionDetails.map(item => [
                                existingId,
                                resolvedPtNo,
                                item.quest_slno || item.id,
                                item.quest_submodslno || resolvedSubmodSlno,
                                item.scores !== undefined ? Number(item.scores) : (item.score !== undefined ? Number(item.score) : 0),
                                item.delay_reason || item.reason || item.delay_remarks || item.remarks || null,
                                created_by || '1',
                                created_by || '1'
                            ]);
                            const detailSql = `INSERT INTO therapy_tdsc_details 
                                (tdsc_id, pt_no, quest_slno, quest_submodslno, scores, delay_reason, created_by, edited_by) 
                                VALUES ?`;
                            pool.query(detailSql, [detailRows], () => {
                                return callBack(null, { tdsc_id: existingId, isUpdate: true });
                            });
                        });
                    } else {
                        return callBack(null, { tdsc_id: existingId, isUpdate: true });
                    }
                });
                return;
            }

            const doInsert = (finalAssignmentId) => {
                const sql = `INSERT INTO therapy_tdsc_scale 
                    (assignment_id, pt_no, age_in_months, quest_submodslno, scores, tdsc_result, remarks, assessed_by, assessment_date, created_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

                pool.query(
                    sql,
                    [
                        finalAssignmentId || null,
                        resolvedPtNo,
                        Number(resolvedAgeMonths) || 0,
                        Number(resolvedSubmodSlno) || 0,
                        finalScoreInt,
                        resolvedResult,
                        remarks || '',
                        resolvedAssessedBy,
                        resolvedAssDate,
                        created_by || '1'
                    ],
                    (error, results) => {
                        if (error) {
                            console.error("Error inserting into therapy_tdsc_scale:", error);
                            return callBack(error);
                        }
                        const tdscId = results.insertId;

                        if (Array.isArray(questionDetails) && questionDetails.length > 0) {
                            const detailRows = questionDetails.map(item => [
                                tdscId,
                                resolvedPtNo,
                                item.quest_slno || item.id,
                                item.quest_submodslno || resolvedSubmodSlno,
                                item.scores !== undefined ? Number(item.scores) : (item.score !== undefined ? Number(item.score) : 0),
                                item.delay_reason || item.reason || item.delay_remarks || item.remarks || null,
                                created_by || '1',
                                created_by || '1'
                            ]);

                            const detailSql = `INSERT INTO therapy_tdsc_details 
                                (tdsc_id, pt_no, quest_slno, quest_submodslno, scores, delay_reason, created_by, edited_by) 
                                VALUES ?`;
                            pool.query(detailSql, [detailRows], (dErr) => {
                                if (dErr) {
                                    console.error("Error inserting into therapy_tdsc_details:", dErr);
                                }
                                return callBack(null, { tdsc_id: tdscId, assignment_id: finalAssignmentId });
                            });
                        } else {
                            return callBack(null, { tdsc_id: tdscId, assignment_id: finalAssignmentId });
                        }
                    }
                );
            };

            const directAssignmentId = assignment_id || assignmentId;
            if (directAssignmentId) {
                doInsert(directAssignmentId);
            } else if (resolvedPtNo) {
                const qAssign = `
                    SELECT assignment_id FROM therapy_assignments 
                    WHERE pt_no = ? OR vsc_slno = ?
                    ORDER BY assignment_id DESC LIMIT 1`;
                pool.query(qAssign, [resolvedPtNo, resolvedPtNo], (err, res) => {
                    if (!err && res && res.length > 0 && res[0].assignment_id) {
                        doInsert(res[0].assignment_id);
                    } else {
                        doInsert(null);
                    }
                });
            } else {
                doInsert(null);
            }
        });
    },

    getTdscAssessmentsByDate: (fromDate, toDate, callBack) => {
        let sql = `SELECT 
            t.tdsc_id,
            t.assignment_id,
            t.pt_no,
            t.age_in_months,
            t.quest_submodslno,
            t.scores,
            t.tdsc_result,
            t.remarks,
            t.assessed_by,
            t.assessment_date,
            t.created_date,
            t.created_by,
            tp.patient_id,
            tp.ptc_ptname,
            tp.pt_no AS mrd_no,
            tp.ptd_dob,
            tp.edd,
            tp.ptc_sex
        FROM therapy_tdsc_scale t
        LEFT JOIN therapy_patient tp ON (
            CAST(t.pt_no AS CHAR) = CAST(tp.pt_no AS CHAR)
            OR CAST(t.pt_no AS CHAR) = CAST(tp.patient_id AS CHAR)
            OR tp.pt_no LIKE CONCAT('%', t.pt_no)
            OR t.pt_no LIKE CONCAT('%', tp.pt_no)
        )`;

        const params = [];
        if (fromDate && toDate) {
            sql += ` WHERE (t.assessment_date BETWEEN ? AND ? OR DATE(t.created_date) BETWEEN ? AND ?)`;
            params.push(fromDate, toDate, fromDate, toDate);
        } else if (fromDate) {
            sql += ` WHERE (t.assessment_date = ? OR DATE(t.created_date) = ?)`;
            params.push(fromDate, fromDate);
        }

        sql += ` ORDER BY t.tdsc_id DESC`;

        pool.query(sql, params, (error, mainResults) => {
            if (error) {
                return callBack(error);
            }
            if (!mainResults || mainResults.length === 0) {
                return callBack(null, []);
            }

            const tdscIds = mainResults.map(r => r.tdsc_id);
            const detailSql = `
                SELECT d.tdsc_dlt_slno, d.tdsc_id, d.pt_no, d.quest_slno, d.quest_submodslno, d.scores, d.delay_reason, d.delay_reason AS remarks, q.quest_desc
                FROM therapy_tdsc_details d
                LEFT JOIN therapy_question_master q ON d.quest_slno = q.quest_slno
                WHERE d.tdsc_id IN (?)`;

            pool.query(detailSql, [tdscIds], (dErr, detailResults) => {
                if (dErr) {
                    console.warn("Notice: Fetching therapy_tdsc_details warning:", dErr?.message);
                    const formatted = mainResults.map(r => ({ ...r, details: [] }));
                    return callBack(null, formatted);
                }

                const detailsMap = {};
                (detailResults || []).forEach(dt => {
                    if (!detailsMap[dt.tdsc_id]) detailsMap[dt.tdsc_id] = [];
                    detailsMap[dt.tdsc_id].push(dt);
                });

                const formattedResults = mainResults.map(r => ({
                    ...r,
                    details: detailsMap[r.tdsc_id] || []
                }));

                return callBack(null, formattedResults);
            });
        });
    },

    saveDenverAssessment: (data, callBack) => {
        const {
            assignment_id, assignmentId,
            pt_no, mrdNo,
            name, pt_name,
            dob,
            assessment_date, date,
            age_in_months, ageMonths,
            age_years, ageYears,
            gender,
            informant,
            test_number, testNumber,
            compliance,
            interest,
            fearfulness,
            attention,
            test_result, testResult,
            remarks,
            assessed_by, examinerName,
            examiner_signature, signature,
            scores,
            questionDetails,
            created_by
        } = data;

        const resolvedPtNo = pt_no || mrdNo || null;
        const resolvedAssDate = (assessment_date || date) ? (assessment_date || date) : new Date().toISOString().split('T')[0];
        const resolvedAgeMonths = age_in_months !== undefined ? age_in_months : (ageMonths !== undefined ? ageMonths : '0');
        const resolvedAgeYears = age_years || ageYears || null;
        const resolvedResult = test_result || testResult || '';
        const resolvedAssessedBy = assessed_by || examinerName || '';
        const resolvedSignature = examiner_signature || signature || '';
        const resolvedTestNum = test_number || testNumber || '1st';
        const scoresMap = scores || {};

        let passCount = 0;
        let failCount = 0;
        let refuseCount = 0;
        if (scoresMap && typeof scoresMap === 'object') {
            Object.values(scoresMap).forEach(v => {
                if (v === 'P' || v === 1) passCount++;
                if (v === 'F' || v === 2) failCount++;
                if (v === 'R' || v === 3) refuseCount++;
            });
        }

        const targetDenverId = data.denver_id || data.id || null;
        const checkSql = targetDenverId
            ? `SELECT denver_id FROM therapy_denver_scale WHERE denver_id = ?`
            : `SELECT denver_id FROM therapy_denver_scale WHERE pt_no = ? AND assessment_date = ?`;
        const checkParams = targetDenverId ? [targetDenverId] : [resolvedPtNo, resolvedAssDate];

        pool.query(checkSql, checkParams, (chkErr, chkRows) => {
            if (!chkErr && chkRows && chkRows.length > 0 && chkRows[0].denver_id) {
                const existingId = chkRows[0].denver_id;
                const updateMaster = `UPDATE therapy_denver_scale 
                    SET dob = ?, age_in_months = ?, age_years = ?, gender = ?, informant = ?, edited_date = NOW(), edited_by = ?
                    WHERE denver_id = ?`;
                pool.query(updateMaster, [
                    dob || null,
                    String(resolvedAgeMonths),
                    resolvedAgeYears,
                    gender || null,
                    informant || null,
                    created_by || '1',
                    existingId
                ], (uErr) => {
                    if (uErr) return callBack(uErr);
                    const updateBehavior = `UPDATE therapy_denver_behavior_eval 
                        SET test_number = ?, compliance = ?, interest = ?, fearfulness = ?, attention = ?, total_passed_count = ?, total_delays_count = ?, total_refusals_count = ?, test_result = ?, remarks = ?, assessed_by = ?, examiner_signature = ?
                        WHERE denver_id = ?`;
                    pool.query(updateBehavior, [
                        resolvedTestNum,
                        compliance || null,
                        interest || null,
                        fearfulness || null,
                        attention || null,
                        passCount,
                        failCount,
                        refuseCount,
                        resolvedResult,
                        remarks || '',
                        resolvedAssessedBy,
                        resolvedSignature,
                        existingId
                    ], () => {
                        let detailRows = [];
                        if (Array.isArray(questionDetails) && questionDetails.length > 0) {
                            detailRows = questionDetails.map(item => [
                                existingId,
                                resolvedPtNo,
                                item.quest_slno || null,
                                item.item_id || item.id || null,
                                item.sector_name || item.sector || 'GROSS MOTOR',
                                String(item.score || item.scores || 'P'),
                                created_by || '1'
                            ]);
                        } else if (scoresMap && typeof scoresMap === 'object') {
                            const itemKeys = Object.keys(scoresMap);
                            detailRows = itemKeys.map(itemId => {
                                let sector = 'GROSS MOTOR';
                                if (itemId.startsWith('l')) sector = 'LANGUAGE';
                                else if (itemId.startsWith('fm')) sector = 'FINE MOTOR - ADAPTIVE';
                                else if (itemId.startsWith('ps')) sector = 'PERSONAL - SOCIAL';

                                return [
                                    existingId,
                                    resolvedPtNo,
                                    null,
                                    itemId,
                                    sector,
                                    String(scoresMap[itemId]),
                                    created_by || '1'
                                ];
                            });
                        }

                        if (detailRows.length > 0) {
                            pool.query(`DELETE FROM therapy_denver_details WHERE denver_id = ?`, [existingId], () => {
                                const detailSql = `INSERT INTO therapy_denver_details 
                                    (denver_id, pt_no, quest_slno, item_id, sector_name, score, created_by) 
                                    VALUES ?`;
                                pool.query(detailSql, [detailRows], () => {
                                    return callBack(null, { denver_id: existingId, isUpdate: true });
                                });
                            });
                        } else {
                            return callBack(null, { denver_id: existingId, isUpdate: true });
                        }
                    });
                });
                return;
            }

            const doInsert = (finalAssignmentId) => {
                // 1. Insert into therapy_denver_scale (Exact user table structure)
                const sqlMaster = `INSERT INTO therapy_denver_scale 
                    (assignment_id, pt_no, dob, assessment_date, age_in_months, age_years, gender, informant, created_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

                pool.query(
                    sqlMaster,
                    [
                        finalAssignmentId || null,
                        resolvedPtNo,
                        dob || null,
                        resolvedAssDate,
                        String(resolvedAgeMonths),
                        resolvedAgeYears,
                        gender || null,
                        informant || null,
                        created_by || '1'
                    ],
                    (err, results) => {
                        if (err) {
                            console.error("Error inserting into therapy_denver_scale:", err);
                            return callBack(err);
                        }
                        const denverId = results.insertId;

                        // 2. Insert into therapy_denver_behavior_eval (Exact user table structure)
                        const sqlBehavior = `INSERT INTO therapy_denver_behavior_eval 
                            (denver_id, test_number, compliance, interest, fearfulness, attention, total_passed_count, total_delays_count, total_refusals_count, test_result, remarks, assessed_by, examiner_signature)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

                        pool.query(
                            sqlBehavior,
                            [
                                denverId,
                                resolvedTestNum,
                                compliance || null,
                                interest || null,
                                fearfulness || null,
                                attention || null,
                                passCount,
                                failCount,
                                refuseCount,
                                resolvedResult,
                                remarks || '',
                                resolvedAssessedBy,
                                resolvedSignature
                            ],
                            (bErr) => {
                                if (bErr) {
                                    console.warn("Notice inserting into therapy_denver_behavior_eval:", bErr?.message);
                                }

                                // 3. Insert into therapy_denver_details (Exact user table structure)
                                let detailRows = [];
                                if (Array.isArray(questionDetails) && questionDetails.length > 0) {
                                    detailRows = questionDetails.map(item => [
                                        denverId,
                                        resolvedPtNo,
                                        item.quest_slno || null,
                                        item.item_id || item.id || null,
                                        item.sector_name || item.sector || 'GROSS MOTOR',
                                        String(item.score || item.scores || 'P'),
                                        created_by || '1'
                                    ]);
                                } else if (scoresMap && typeof scoresMap === 'object') {
                                    const itemKeys = Object.keys(scoresMap);
                                    detailRows = itemKeys.map(itemId => {
                                        let sector = 'GROSS MOTOR';
                                        if (itemId.startsWith('l')) sector = 'LANGUAGE';
                                        else if (itemId.startsWith('fm')) sector = 'FINE MOTOR - ADAPTIVE';
                                        else if (itemId.startsWith('ps')) sector = 'PERSONAL - SOCIAL';

                                        return [
                                            denverId,
                                            resolvedPtNo,
                                            null,
                                            itemId,
                                            sector,
                                            String(scoresMap[itemId]),
                                            created_by || '1'
                                        ];
                                    });
                                }

                                if (detailRows.length > 0) {
                                    const detailSql = `INSERT INTO therapy_denver_details 
                                        (denver_id, pt_no, quest_slno, item_id, sector_name, score, created_by) 
                                        VALUES ?`;

                                    pool.query(detailSql, [detailRows], (dErr) => {
                                        if (dErr) {
                                            console.warn("Notice inserting into therapy_denver_details:", dErr?.message);
                                        }
                                        return callBack(null, { denver_id: denverId, assignment_id: finalAssignmentId });
                                    });
                                } else {
                                    return callBack(null, { denver_id: denverId, assignment_id: finalAssignmentId });
                                }
                            }
                        );
                    }
                );
            };

            const directAssignmentId = assignment_id || assignmentId;
            if (directAssignmentId) {
                doInsert(directAssignmentId);
            } else if (resolvedPtNo) {
                const qAssign = `
                    SELECT assignment_id FROM therapy_assignments 
                    WHERE pt_no = ? OR vsc_slno = ?
                    ORDER BY assignment_id DESC LIMIT 1`;
                pool.query(qAssign, [resolvedPtNo, resolvedPtNo], (err, res) => {
                    if (!err && res && res.length > 0 && res[0].assignment_id) {
                        doInsert(res[0].assignment_id);
                    } else {
                        doInsert(null);
                    }
                });
            } else {
                doInsert(null);
            }
        });
    },

    getDenverAssessmentsByDate: (fromDate, toDate, callBack) => {
        let sql = `SELECT 
            s.denver_id,
            s.assignment_id,
            s.pt_no,
            s.dob,
            s.assessment_date,
            s.age_in_months,
            s.age_years,
            s.gender,
            s.informant,
            s.created_date,
            s.created_by,
            b.test_number,
            b.compliance,
            b.interest,
            b.fearfulness,
            b.attention,
            b.total_passed_count,
            b.total_delays_count,
            b.total_refusals_count,
            b.test_result,
            b.remarks,
            b.assessed_by,
            b.examiner_signature,
            tp.patient_id,
            tp.ptc_ptname AS patient_name,
            tp.pt_no AS mrd_no,
            tp.ptd_dob,
            tp.edd,
            tp.ptc_sex
        FROM therapy_denver_scale s
        LEFT JOIN therapy_denver_behavior_eval b ON s.denver_id = b.denver_id
        LEFT JOIN therapy_patient tp ON (
            CAST(s.pt_no AS CHAR) = CAST(tp.pt_no AS CHAR)
            OR CAST(s.pt_no AS CHAR) = CAST(tp.patient_id AS CHAR)
            OR tp.pt_no LIKE CONCAT('%', s.pt_no)
            OR s.pt_no LIKE CONCAT('%', tp.pt_no)
        )`;

        const params = [];
        if (fromDate && toDate) {
            sql += ` WHERE (s.assessment_date BETWEEN ? AND ? OR DATE(s.created_date) BETWEEN ? AND ?)`;
            params.push(fromDate, toDate, fromDate, toDate);
        } else if (fromDate) {
            sql += ` WHERE (s.assessment_date = ? OR DATE(s.created_date) = ?)`;
            params.push(fromDate, fromDate);
        }

        sql += ` ORDER BY s.denver_id DESC`;

        pool.query(sql, params, (error, mainResults) => {
            if (error) {
                return callBack(error);
            }
            if (!mainResults || mainResults.length === 0) {
                return callBack(null, []);
            }

            const denverIds = mainResults.map(r => r.denver_id);
            const detailSql = `
                SELECT d.denver_dlt_slno, d.denver_id, d.pt_no, d.quest_slno, d.item_id, d.sector_name, d.score
                FROM therapy_denver_details d
                WHERE d.denver_id IN (?)`;

            pool.query(detailSql, [denverIds], (dErr, detailResults) => {
                const detailsMap = {};
                (detailResults || []).forEach(dt => {
                    if (!detailsMap[dt.denver_id]) detailsMap[dt.denver_id] = [];
                    detailsMap[dt.denver_id].push(dt);
                });

                const formattedResults = mainResults.map(row => {
                    const dtList = detailsMap[row.denver_id] || [];
                    const scoresMap = {};
                    dtList.forEach(dt => {
                        if (dt.item_id) {
                            scoresMap[dt.item_id] = dt.score;
                        }
                    });

                    return {
                        id: row.denver_id,
                        denver_id: row.denver_id,
                        assignment_id: row.assignment_id,
                        mrdNo: row.mrd_no || row.pt_no,
                        pt_no: row.pt_no,
                        name: row.patient_name || `Patient (${row.pt_no})`,
                        pt_name: row.patient_name,
                        dob: row.dob ? new Date(row.dob).toISOString().split('T')[0] : '',
                        date: row.assessment_date ? new Date(row.assessment_date).toISOString().split('T')[0] : (row.created_date ? new Date(row.created_date).toISOString().split('T')[0] : ''),
                        ageMonths: row.age_in_months,
                        ageYears: row.age_years,
                        gender: row.gender,
                        informant: row.informant,
                        testNumber: row.test_number || '1st',
                        compliance: row.compliance,
                        interest: row.interest,
                        fearfulness: row.fearfulness,
                        attention: row.attention,
                        testResult: row.test_result,
                        remarks: row.remarks,
                        examinerName: row.assessed_by,
                        signature: row.examiner_signature,
                        scores: scoresMap,
                        details: dtList,
                        created_date: row.created_date
                    };
                });

                return callBack(null, formattedResults);
            });
        });
    },

    saveMChatAssessment: (data, callBack) => {
        const {
            assignment_id, assignmentId,
            pt_no, mrdNo,
            assessment_date, date,
            scores, totalFailedScore, total_failed_score,
            risk_level, riskLevel,
            followup_action, actionRecommendation,
            remarks, clinicalNotes,
            assessed_by, examinerName,
            examiner_signature, signature,
            questionDetails,
            responses,
            created_by
        } = data;

        const resolvedPtNo = pt_no || mrdNo || null;
        const resolvedAssDate = (assessment_date || date) ? (assessment_date || date) : new Date().toISOString().split('T')[0];
        const resolvedRisk = risk_level || riskLevel || 'LOW RISK';
        const resolvedFollowup = followup_action || actionRecommendation || '';
        const resolvedRemarks = remarks || clinicalNotes || '';
        const resolvedAssessedBy = assessed_by || examinerName || '';
        const resolvedSignature = examiner_signature || signature || '';
        const resolvedScore = totalFailedScore !== undefined ? totalFailedScore : (total_failed_score !== undefined ? total_failed_score : (typeof scores === 'number' ? scores : 0));

        const targetMChatId = data.mchat_id || data.id || null;
        const checkSql = targetMChatId
            ? `SELECT mchat_id FROM therapy_mchat_scale WHERE mchat_id = ?`
            : `SELECT mchat_id FROM therapy_mchat_scale WHERE pt_no = ? AND assessment_date = ?`;
        const checkParams = targetMChatId ? [targetMChatId] : [resolvedPtNo, resolvedAssDate];

        pool.query(checkSql, checkParams, (chkErr, chkRows) => {
            if (!chkErr && chkRows && chkRows.length > 0 && chkRows[0].mchat_id) {
                const existingId = chkRows[0].mchat_id;
                const updateMaster = `UPDATE therapy_mchat_scale 
                    SET scores = ?, risk_level = ?, followup_action = ?, remarks = ?, assessed_by = ?, examiner_signature = ?, edited_date = NOW(), edited_by = ?
                    WHERE mchat_id = ?`;
                pool.query(updateMaster, [
                    resolvedScore,
                    resolvedRisk,
                    resolvedFollowup,
                    resolvedRemarks,
                    resolvedAssessedBy,
                    resolvedSignature,
                    created_by || '1',
                    existingId
                ], (uErr) => {
                    if (uErr) {
                        console.error("Error updating therapy_mchat_scale:", uErr);
                        return callBack(uErr);
                    }
                    let detailRows = [];
                    if (Array.isArray(questionDetails) && questionDetails.length > 0) {
                        detailRows = questionDetails.map(item => [
                            existingId,
                            resolvedPtNo,
                            item.quest_slno || item.id || null,
                            item.quest_submodslno || null,
                            item.isAtRisk ? 1 : (item.scores !== undefined ? item.scores : 0),
                            String(item.response_val || item.val || ''),
                            created_by || '1'
                        ]);
                    } else if (responses && typeof responses === 'object') {
                        detailRows = Object.keys(responses).map(itemId => {
                            const val = responses[itemId];
                            return [
                                existingId,
                                resolvedPtNo,
                                isNaN(itemId) ? null : Number(itemId),
                                null,
                                val === true ? 1 : 0,
                                val === true ? 'YES' : (val === false ? 'NO' : ''),
                                created_by || '1'
                            ];
                        });
                    }

                    pool.query(`DELETE FROM therapy_mchat_details WHERE mchat_id = ?`, [existingId], () => {
                        if (detailRows.length > 0) {
                            const detailSql = `INSERT INTO therapy_mchat_details 
                                (mchat_id, pt_no, quest_slno, quest_submodslno, scores, response_val, created_by) 
                                VALUES ?`;
                            pool.query(detailSql, [detailRows], () => {
                                return callBack(null, { mchat_id: existingId, assignment_id: assignment_id || null, isUpdate: true });
                            });
                        } else {
                            return callBack(null, { mchat_id: existingId, assignment_id: assignment_id || null, isUpdate: true });
                        }
                    });
                });
                return;
            }

            const doInsert = (finalAssignmentId) => {
                const sqlMaster = `INSERT INTO therapy_mchat_scale 
                    (assignment_id, pt_no, scores, risk_level, followup_action, remarks, assessed_by, examiner_signature, assessment_date, created_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

                pool.query(
                    sqlMaster,
                    [
                        finalAssignmentId || null,
                        resolvedPtNo,
                        resolvedScore,
                        resolvedRisk,
                        resolvedFollowup,
                        resolvedRemarks,
                        resolvedAssessedBy,
                        resolvedSignature,
                        resolvedAssDate,
                        created_by || '1'
                    ],
                    (err, results) => {
                        if (err) {
                            console.error("Error inserting into therapy_mchat_scale:", err);
                            return callBack(err);
                        }
                        const mchatId = results.insertId;

                        let detailRows = [];
                        if (Array.isArray(questionDetails) && questionDetails.length > 0) {
                            detailRows = questionDetails.map(item => [
                                mchatId,
                                resolvedPtNo,
                                item.quest_slno || item.id || null,
                                item.quest_submodslno || null,
                                item.isAtRisk ? 1 : (item.scores !== undefined ? item.scores : 0),
                                String(item.response_val || item.val || ''),
                                created_by || '1'
                            ]);
                        } else if (responses && typeof responses === 'object') {
                            detailRows = Object.keys(responses).map(itemId => {
                                const val = responses[itemId];
                                return [
                                    mchatId,
                                    resolvedPtNo,
                                    isNaN(itemId) ? null : Number(itemId),
                                    null,
                                    val === true ? 1 : 0,
                                    val === true ? 'YES' : (val === false ? 'NO' : ''),
                                    created_by || '1'
                                ];
                            });
                        }

                        if (detailRows.length > 0) {
                            const detailSql = `INSERT INTO therapy_mchat_details 
                                (mchat_id, pt_no, quest_slno, quest_submodslno, scores, response_val, created_by) 
                                VALUES ?`;

                            pool.query(detailSql, [detailRows], (dErr) => {
                                if (dErr) {
                                    console.warn("Notice inserting into therapy_mchat_details:", dErr?.message);
                                }
                                return callBack(null, { mchat_id: mchatId, assignment_id: finalAssignmentId });
                            });
                        } else {
                            return callBack(null, { mchat_id: mchatId, assignment_id: finalAssignmentId });
                        }
                    }
                );
            };

            const directAssignmentId = assignment_id || assignmentId;
            if (directAssignmentId) {
                doInsert(directAssignmentId);
            } else if (resolvedPtNo) {
                const qAssign = `
                    SELECT assignment_id FROM therapy_assignments 
                    WHERE pt_no = ? OR vsc_slno = ?
                    ORDER BY assignment_id DESC LIMIT 1`;
                pool.query(qAssign, [resolvedPtNo, resolvedPtNo], (err, res) => {
                    if (!err && res && res.length > 0 && res[0].assignment_id) {
                        doInsert(res[0].assignment_id);
                    } else {
                        doInsert(null);
                    }
                });
            } else {
                doInsert(null);
            }
        });
    },

    getMChatAssessmentsByDate: (fromDate, toDate, callBack) => {
        let sql = `SELECT 
            s.mchat_id,
            s.assignment_id,
            s.pt_no,
            s.scores AS total_failed_score,
            s.risk_level,
            s.followup_action,
            s.remarks,
            s.assessed_by,
            s.examiner_signature,
            s.assessment_date,
            s.created_date,
            s.created_by,
            tp.patient_id,
            tp.ptc_ptname AS patient_name,
            tp.pt_no AS mrd_no,
            tp.ptd_dob,
            tp.edd,
            tp.ptc_sex
        FROM therapy_mchat_scale s
        LEFT JOIN therapy_patient tp ON (
            CAST(s.pt_no AS CHAR) = CAST(tp.pt_no AS CHAR)
            OR CAST(s.pt_no AS CHAR) = CAST(tp.patient_id AS CHAR)
            OR tp.pt_no LIKE CONCAT('%', s.pt_no)
            OR s.pt_no LIKE CONCAT('%', tp.pt_no)
        )`;

        const params = [];
        if (fromDate && toDate) {
            sql += ` WHERE (s.assessment_date BETWEEN ? AND ? OR DATE(s.created_date) BETWEEN ? AND ?)`;
            params.push(fromDate, toDate, fromDate, toDate);
        } else if (fromDate) {
            sql += ` WHERE (s.assessment_date = ? OR DATE(s.created_date) = ?)`;
            params.push(fromDate, fromDate);
        }

        sql += ` ORDER BY s.mchat_id DESC`;

        pool.query(sql, params, (error, mainResults) => {
            if (error) {
                return callBack(error);
            }
            if (!mainResults || mainResults.length === 0) {
                return callBack(null, []);
            }

            const mchatIds = mainResults.map(r => r.mchat_id);
            const detailSql = `
                SELECT d.mchat_dlt_slno, d.mchat_id, d.pt_no, d.quest_slno, d.quest_submodslno, d.scores, d.response_val
                FROM therapy_mchat_details d
                WHERE d.mchat_id IN (?)`;

            pool.query(detailSql, [mchatIds], (dErr, detailResults) => {
                const detailsMap = {};
                (detailResults || []).forEach(dt => {
                    if (!detailsMap[dt.mchat_id]) detailsMap[dt.mchat_id] = [];
                    detailsMap[dt.mchat_id].push(dt);
                });

                const formattedResults = mainResults.map(row => {
                    const dtList = detailsMap[row.mchat_id] || [];
                    const responsesMap = {};
                    dtList.forEach(dt => {
                        if (dt.quest_slno) {
                            responsesMap[dt.quest_slno] = dt.response_val === 'YES' ? true : (dt.response_val === 'NO' ? false : null);
                        }
                    });

                    return {
                        id: row.mchat_id,
                        mchat_id: row.mchat_id,
                        assignment_id: row.assignment_id,
                        mrdNo: row.mrd_no || row.pt_no,
                        pt_no: row.pt_no,
                        name: row.patient_name || `Patient (${row.pt_no})`,
                        pt_name: row.patient_name,
                        dob: row.ptd_dob ? new Date(row.ptd_dob).toISOString().split('T')[0] : '',
                        gender: row.ptc_sex || '',
                        date: row.assessment_date ? new Date(row.assessment_date).toISOString().split('T')[0] : (row.created_date ? new Date(row.created_date).toISOString().split('T')[0] : ''),
                        totalFailedScore: row.total_failed_score || 0,
                        riskLevel: row.risk_level || 'LOW RISK',
                        actionRecommendation: row.followup_action || '',
                        clinicalNotes: row.remarks || '',
                        examinerName: row.assessed_by || '',
                        signature: row.examiner_signature || '',
                        responses: responsesMap,
                        details: dtList,
                        created_date: row.created_date
                    };
                });

                return callBack(null, formattedResults);
            });
        });
    },

    saveVsmsAssessment: (data, callBack) => {
        const {
            assignment_id,
            assignmentId,
            pt_no,
            mrdNo,
            chronoAgeYrs,
            chronological_age_years,
            chronoAgeMo,
            socialAgeMo,
            social_age_sa,
            totalScore,
            basalScore,
            sq,
            category,
            responses,
            questionDetails,
            examinerName,
            assessed_by,
            assessment_date,
            created_by
        } = data;

        const resolvedPtNo = pt_no || mrdNo || '';
        const resolvedChronoAgeYrs = chronological_age_years || chronoAgeYrs || (chronoAgeMo ? chronoAgeMo / 12 : 0);
        const resolvedSocialAgeSa = social_age_sa || socialAgeMo || 0;
        const resolvedScore = totalScore || 0;
        const resolvedAssessedBy = assessed_by || examinerName || '';
        const resolvedAssDate = assessment_date || new Date().toISOString().split('T')[0];

        const targetVsmsId = data.vsms_id || data.id || null;
        const checkSql = targetVsmsId
            ? `SELECT vsms_id FROM therapy_vsms_scale WHERE vsms_id = ?`
            : `SELECT vsms_id FROM therapy_vsms_scale WHERE pt_no = ? AND assessment_date = ?`;
        const checkParams = targetVsmsId ? [targetVsmsId] : [resolvedPtNo, resolvedAssDate];

        pool.query(checkSql, checkParams, (chkErr, chkRows) => {
            if (!chkErr && chkRows && chkRows.length > 0 && chkRows[0].vsms_id) {
                const existingId = chkRows[0].vsms_id;
                const updateMaster = `UPDATE therapy_vsms_scale 
                    SET chronological_age_years = ?, social_age_sa = ?, scores = ?, assessed_by = ?, edited_date = NOW(), edited_by = ?
                    WHERE vsms_id = ?`;
                pool.query(updateMaster, [
                    resolvedChronoAgeYrs,
                    resolvedSocialAgeSa,
                    resolvedScore,
                    resolvedAssessedBy,
                    created_by || '1',
                    existingId
                ], (uErr) => {
                    if (uErr) {
                        console.error("Error updating therapy_vsms_scale:", uErr);
                        return callBack(uErr);
                    }
                    let detailRows = [];
                    if (Array.isArray(questionDetails) && questionDetails.length > 0) {
                        detailRows = questionDetails.map(item => [
                            existingId,
                            resolvedPtNo,
                            item.quest_slno || item.id || null,
                            item.quest_submodslno || null,
                            item.scores !== undefined ? item.scores : (item.val === 'YES' || item.val === true ? 1 : 0),
                            String(item.response_val || item.val || ''),
                            created_by || '1'
                        ]);
                    } else if (responses && typeof responses === 'object') {
                        detailRows = Object.keys(responses).map(itemId => {
                            const val = responses[itemId];
                            return [
                                existingId,
                                resolvedPtNo,
                                isNaN(itemId) ? null : Number(itemId),
                                null,
                                val === true ? 1 : 0,
                                val === true ? 'YES' : (val === false ? 'NO' : ''),
                                created_by || '1'
                            ];
                        });
                    }

                    pool.query(`DELETE FROM therapy_vsms_details WHERE vsms_id = ?`, [existingId], () => {
                        if (detailRows.length > 0) {
                            const detailSql = `INSERT INTO therapy_vsms_details 
                                (vsms_id, pt_no, quest_slno, quest_submodslno, scores, response_val, created_by) 
                                VALUES ?`;
                            pool.query(detailSql, [detailRows], () => {
                                return callBack(null, { vsms_id: existingId, assignment_id: assignment_id || null, isUpdate: true });
                            });
                        } else {
                            return callBack(null, { vsms_id: existingId, assignment_id: assignment_id || null, isUpdate: true });
                        }
                    });
                });
                return;
            }

            const doInsert = (finalAssignmentId) => {
                const mainSql = `INSERT INTO therapy_vsms_scale 
                    (assignment_id, pt_no, chronological_age_years, social_age_sa, scores, assessed_by, assessment_date, created_by) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

                pool.query(
                    mainSql,
                    [
                        finalAssignmentId || null,
                        resolvedPtNo,
                        resolvedChronoAgeYrs,
                        resolvedSocialAgeSa,
                        resolvedScore,
                        resolvedAssessedBy,
                        resolvedAssDate,
                        created_by || '1'
                    ],
                    (err, results) => {
                        if (err) {
                            console.error("Error inserting into therapy_vsms_scale:", err);
                            return callBack(err);
                        }
                        const vsmsId = results.insertId;

                        let detailRows = [];
                        if (Array.isArray(questionDetails) && questionDetails.length > 0) {
                            detailRows = questionDetails.map(item => [
                                vsmsId,
                                resolvedPtNo,
                                item.quest_slno || item.id || null,
                                item.quest_submodslno || null,
                                item.scores !== undefined ? item.scores : (item.val === 'YES' || item.val === true ? 1 : 0),
                                String(item.response_val || item.val || ''),
                                created_by || '1'
                            ]);
                        } else if (responses && typeof responses === 'object') {
                            detailRows = Object.keys(responses).map(itemId => {
                                const val = responses[itemId];
                                return [
                                    vsmsId,
                                    resolvedPtNo,
                                    isNaN(itemId) ? null : Number(itemId),
                                    null,
                                    val === true ? 1 : 0,
                                    val === true ? 'YES' : (val === false ? 'NO' : ''),
                                    created_by || '1'
                                ];
                            });
                        }

                        if (detailRows.length > 0) {
                            const detailSql = `INSERT INTO therapy_vsms_details 
                                (vsms_id, pt_no, quest_slno, quest_submodslno, scores, response_val, created_by) 
                                VALUES ?`;

                            pool.query(detailSql, [detailRows], (dErr) => {
                                if (dErr) {
                                    console.warn("Notice inserting into therapy_vsms_details:", dErr?.message);
                                }
                                return callBack(null, { vsms_id: vsmsId, assignment_id: finalAssignmentId });
                            });
                        } else {
                            return callBack(null, { vsms_id: vsmsId, assignment_id: finalAssignmentId });
                        }
                    }
                );
            };

            const directAssignmentId = assignment_id || assignmentId;
            if (directAssignmentId) {
                doInsert(directAssignmentId);
            } else if (resolvedPtNo) {
                const qAssign = `
                    SELECT assignment_id FROM therapy_assignments 
                    WHERE pt_no = ? OR vsc_slno = ?
                    ORDER BY assignment_id DESC LIMIT 1`;
                pool.query(qAssign, [resolvedPtNo, resolvedPtNo], (err, res) => {
                    if (!err && res && res.length > 0 && res[0].assignment_id) {
                        doInsert(res[0].assignment_id);
                    } else {
                        doInsert(null);
                    }
                });
            } else {
                doInsert(null);
            }
        });
    },

    getVsmsAssessmentsByDate: (fromDate, toDate, callBack) => {
        let sql = `SELECT 
            s.vsms_id,
            s.assignment_id,
            s.pt_no,
            s.chronological_age_years,
            s.social_age_sa,
            s.scores,
            s.assessed_by,
            s.assessment_date,
            s.created_date,
            s.created_by,
            tp.patient_id,
            tp.ptc_ptname AS patient_name,
            tp.pt_no AS mrd_no,
            tp.ptd_dob,
            tp.edd,
            tp.ptc_sex,
            tp.ptn_yearage,
            tp.ptn_monthage
        FROM therapy_vsms_scale s
        LEFT JOIN therapy_patient tp ON (
            CAST(s.pt_no AS CHAR) = CAST(tp.pt_no AS CHAR)
            OR CAST(s.pt_no AS CHAR) = CAST(tp.patient_id AS CHAR)
            OR tp.pt_no LIKE CONCAT('%', s.pt_no)
            OR s.pt_no LIKE CONCAT('%', tp.pt_no)
        )`;

        const params = [];
        if (fromDate && toDate) {
            sql += ` WHERE (s.assessment_date BETWEEN ? AND ? OR DATE(s.created_date) BETWEEN ? AND ?)`;
            params.push(fromDate, toDate, fromDate, toDate);
        } else if (fromDate) {
            sql += ` WHERE (s.assessment_date = ? OR DATE(s.created_date) = ?)`;
            params.push(fromDate, fromDate);
        }

        sql += ` ORDER BY s.vsms_id DESC`;

        pool.query(sql, params, (error, mainResults) => {
            if (error) {
                return callBack(error);
            }
            if (!mainResults || mainResults.length === 0) {
                return callBack(null, []);
            }

            const vsmsIds = mainResults.map(r => r.vsms_id);
            const detailSql = `
                SELECT d.vsms_dlt_slno, d.vsms_id, d.pt_no, d.quest_slno, d.quest_submodslno, d.scores, d.response_val
                FROM therapy_vsms_details d
                WHERE d.vsms_id IN (?)`;

            pool.query(detailSql, [vsmsIds], (dErr, detailResults) => {
                const detailsMap = {};
                (detailResults || []).forEach(dt => {
                    if (!detailsMap[dt.vsms_id]) detailsMap[dt.vsms_id] = [];
                    detailsMap[dt.vsms_id].push(dt);
                });

                const formattedResults = mainResults.map(row => {
                    const dtList = detailsMap[row.vsms_id] || [];
                    const responsesMap = {};
                    dtList.forEach(dt => {
                        if (dt.quest_slno) {
                            responsesMap[dt.quest_slno] = dt.response_val === 'YES' ? true : (dt.response_val === 'NO' ? false : null);
                        }
                    });

                    const chronoAgeYrs = Number(row.chronological_age_years) || 0;
                    const socialAgeMo = Number(row.social_age_sa) || 0;
                    const sq = chronoAgeYrs > 0 ? Math.round(((socialAgeMo / (chronoAgeYrs * 12)) * 100) * 10) / 10 : 0;

                    return {
                        id: row.vsms_id,
                        vsms_id: row.vsms_id,
                        assignment_id: row.assignment_id,
                        mrdNo: row.mrd_no || row.pt_no,
                        pt_no: row.pt_no,
                        name: row.patient_name || `Patient (${row.pt_no})`,
                        pt_name: row.patient_name,
                        dob: row.ptd_dob ? new Date(row.ptd_dob).toISOString().split('T')[0] : '',
                        gender: row.ptc_sex || '',
                        date: row.assessment_date ? new Date(row.assessment_date).toISOString().split('T')[0] : (row.created_date ? new Date(row.created_date).toISOString().split('T')[0] : ''),
                        chronoAgeYrs: chronoAgeYrs,
                        socialAgeMo: socialAgeMo,
                        totalScore: row.scores || 0,
                        sq: sq,
                        examinerName: row.assessed_by || '',
                        responses: responsesMap,
                        details: dtList,
                        created_date: row.created_date
                    };
                });

                return callBack(null, formattedResults);
            });
        });
    },

    saveTabcAssessment: (data, callBack) => {
        const {
            assignment_id,
            assignmentId,
            pt_no,
            mrdNo,
            quest_submodslno,
            total_score,
            totalScore,
            result,
            cutoff_result,
            cutoffResult,
            assessed_by,
            examinerName,
            assessment_date,
            date,
            created_by,
            questionDetails,
            responses
        } = data;

        const resolvedPtNo = pt_no || mrdNo || '';
        const resolvedScore = total_score !== undefined ? total_score : (totalScore || 0);
        const resolvedResult = result || cutoff_result || cutoffResult || 'Normal';
        const resolvedAssessedBy = assessed_by || examinerName || 'Therapist';
        const resolvedAssDate = assessment_date || date || new Date().toISOString().split('T')[0];
        const resolvedCreatedBy = created_by || '1';

        const targetTabcId = data.tabc_id || data.id || null;
        const checkSql = targetTabcId
            ? `SELECT tabc_id FROM therapy_tabc_scale WHERE tabc_id = ?`
            : `SELECT tabc_id FROM therapy_tabc_scale WHERE pt_no = ? AND assessment_date = ?`;
        const checkParams = targetTabcId ? [targetTabcId] : [resolvedPtNo, resolvedAssDate];

        pool.query(checkSql, checkParams, (chkErr, chkRows) => {
            if (!chkErr && chkRows && chkRows.length > 0 && chkRows[0].tabc_id) {
                const existingId = chkRows[0].tabc_id;
                const updateMaster = `UPDATE therapy_tabc_scale 
                    SET quest_submodslno = ?, total_score = ?, result = ?, assessed_by = ?, edited_date = NOW(), edited_by = ?
                    WHERE tabc_id = ?`;
                pool.query(updateMaster, [
                    quest_submodslno || null,
                    resolvedScore,
                    resolvedResult,
                    resolvedAssessedBy,
                    resolvedCreatedBy,
                    existingId
                ], (uErr) => {
                    if (uErr) {
                        console.error("Error updating therapy_tabc_scale:", uErr);
                        return callBack(uErr);
                    }
                    let detailRows = [];
                    if (Array.isArray(questionDetails) && questionDetails.length > 0) {
                        detailRows = questionDetails.map(item => [
                            existingId,
                            resolvedPtNo,
                            item.quest_slno || item.id || null,
                            item.quest_submodslno || null,
                            item.scores !== undefined ? item.scores : (item.val !== undefined ? item.val : 0),
                            String(item.response_val || item.val || ''),
                            item.remarks || null,
                            resolvedCreatedBy,
                            resolvedCreatedBy
                        ]);
                    } else if (responses && typeof responses === 'object') {
                        detailRows = Object.keys(responses).map(itemId => {
                            const val = responses[itemId];
                            return [
                                existingId,
                                resolvedPtNo,
                                isNaN(itemId) ? null : Number(itemId),
                                null,
                                typeof val === 'number' ? val : (val === true ? 1 : 0),
                                String(val || ''),
                                null,
                                resolvedCreatedBy,
                                resolvedCreatedBy
                            ];
                        });
                    }

                    pool.query(`DELETE FROM therapy_tabc_details WHERE tabc_id = ?`, [existingId], () => {
                        if (detailRows.length > 0) {
                            const detailSql = `INSERT INTO therapy_tabc_details 
                                (tabc_id, pt_no, quest_slno, quest_submodslno, scores, response_val, remarks, created_by, edited_by) 
                                VALUES ?`;
                            pool.query(detailSql, [detailRows], () => {
                                return callBack(null, { tabc_id: existingId, assignment_id: assignment_id || null, isUpdate: true });
                            });
                        } else {
                            return callBack(null, { tabc_id: existingId, assignment_id: assignment_id || null, isUpdate: true });
                        }
                    });
                });
                return;
            }

            const doInsert = (finalAssignmentId) => {
                const mainSql = `INSERT INTO therapy_tabc_scale 
                    (assignment_id, pt_no, quest_submodslno, total_score, result, assessed_by, assessment_date, created_by, edited_by) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

                pool.query(
                    mainSql,
                    [
                        finalAssignmentId || null,
                        resolvedPtNo,
                        quest_submodslno || null,
                        resolvedScore,
                        resolvedResult,
                        resolvedAssessedBy,
                        resolvedAssDate,
                        resolvedCreatedBy,
                        resolvedCreatedBy
                    ],
                    (err, results) => {
                        if (err) {
                            console.error("Error inserting into therapy_tabc_scale:", err);
                            return callBack(err);
                        }
                        const tabcId = results.insertId;

                        let detailRows = [];
                        if (Array.isArray(questionDetails) && questionDetails.length > 0) {
                            detailRows = questionDetails.map(item => [
                                tabcId,
                                resolvedPtNo,
                                item.quest_slno || item.id || null,
                                item.quest_submodslno || null,
                                item.scores !== undefined ? item.scores : (item.val !== undefined ? item.val : 0),
                                String(item.response_val || item.val || ''),
                                item.remarks || null,
                                resolvedCreatedBy,
                                resolvedCreatedBy
                            ]);
                        } else if (responses && typeof responses === 'object') {
                            detailRows = Object.keys(responses).map(itemId => {
                                const val = responses[itemId];
                                return [
                                    tabcId,
                                    resolvedPtNo,
                                    isNaN(itemId) ? null : Number(itemId),
                                    null,
                                    typeof val === 'number' ? val : (val === true ? 1 : 0),
                                    String(val || ''),
                                    null,
                                    resolvedCreatedBy,
                                    resolvedCreatedBy
                                ];
                            });
                        }

                        if (detailRows.length > 0) {
                            const detailSql = `INSERT INTO therapy_tabc_details 
                                (tabc_id, pt_no, quest_slno, quest_submodslno, scores, response_val, remarks, created_by, edited_by) 
                                VALUES ?`;

                            pool.query(detailSql, [detailRows], (dErr) => {
                                if (dErr) {
                                    console.warn("Notice inserting into therapy_tabc_details:", dErr?.message);
                                }
                                return callBack(null, { tabc_id: tabcId, assignment_id: finalAssignmentId });
                            });
                        } else {
                            return callBack(null, { tabc_id: tabcId, assignment_id: finalAssignmentId });
                        }
                    }
                );
            };

            const directAssignmentId = assignment_id || assignmentId;
            if (directAssignmentId) {
                doInsert(directAssignmentId);
            } else if (resolvedPtNo) {
                const qAssign = `
                    SELECT assignment_id FROM therapy_assignments 
                    WHERE pt_no = ? OR vsc_slno = ?
                    ORDER BY assignment_id DESC LIMIT 1`;
                pool.query(qAssign, [resolvedPtNo, resolvedPtNo], (err, res) => {
                    if (!err && res && res.length > 0 && res[0].assignment_id) {
                        doInsert(res[0].assignment_id);
                    } else {
                        doInsert(null);
                    }
                });
            } else {
                doInsert(null);
            }
        });
    },

    getTabcAssessmentsByDate: (fromDate, toDate, callBack) => {
        let sql = `SELECT 
            s.tabc_id,
            s.assignment_id,
            s.pt_no,
            s.quest_submodslno,
            s.total_score,
            s.result,
            s.assessed_by,
            s.assessment_date,
            s.created_date,
            s.created_by,
            tp.patient_id,
            tp.ptc_ptname AS patient_name,
            tp.pt_no AS mrd_no,
            tp.ptd_dob,
            tp.edd,
            tp.ptc_sex,
            tp.ptn_yearage,
            tp.ptn_monthage
        FROM therapy_tabc_scale s
        LEFT JOIN therapy_patient tp ON (
            CAST(s.pt_no AS CHAR) = CAST(tp.pt_no AS CHAR)
            OR CAST(s.pt_no AS CHAR) = CAST(tp.patient_id AS CHAR)
            OR tp.pt_no LIKE CONCAT('%', s.pt_no)
            OR s.pt_no LIKE CONCAT('%', tp.pt_no)
        )`;

        const params = [];
        if (fromDate && toDate) {
            sql += ` WHERE (s.assessment_date BETWEEN ? AND ? OR DATE(s.created_date) BETWEEN ? AND ?)`;
            params.push(fromDate, toDate, fromDate, toDate);
        } else if (fromDate) {
            sql += ` WHERE (s.assessment_date = ? OR DATE(s.created_date) = ?)`;
            params.push(fromDate, fromDate);
        }

        sql += ` ORDER BY s.tabc_id DESC`;

        pool.query(sql, params, (error, mainResults) => {
            if (error) {
                return callBack(error);
            }
            if (!mainResults || mainResults.length === 0) {
                return callBack(null, []);
            }

            const tabcIds = mainResults.map(r => r.tabc_id);
            const detailSql = `
                SELECT d.tabc_dlt_slno, d.tabc_id, d.pt_no, d.quest_slno, d.quest_submodslno, d.scores, d.response_val, d.remarks
                FROM therapy_tabc_details d
                WHERE d.tabc_id IN (?)`;

            pool.query(detailSql, [tabcIds], (dErr, detailResults) => {
                const detailsMap = {};
                (detailResults || []).forEach(dt => {
                    if (!detailsMap[dt.tabc_id]) detailsMap[dt.tabc_id] = [];
                    detailsMap[dt.tabc_id].push(dt);
                });

                const formattedResults = mainResults.map(row => {
                    const dtList = detailsMap[row.tabc_id] || [];
                    const responsesMap = {};
                    dtList.forEach(dt => {
                        if (dt.quest_slno) {
                            responsesMap[dt.quest_slno] = dt.scores !== undefined ? dt.scores : (dt.response_val ? Number(dt.response_val) : 0);
                        }
                    });

                    return {
                        id: row.tabc_id,
                        tabc_id: row.tabc_id,
                        assignment_id: row.assignment_id,
                        mrdNo: row.mrd_no || row.pt_no,
                        pt_no: row.pt_no,
                        name: row.patient_name || `Patient (${row.pt_no})`,
                        pt_name: row.patient_name,
                        dob: row.ptd_dob ? new Date(row.ptd_dob).toISOString().split('T')[0] : '',
                        gender: row.ptc_sex || '',
                        date: row.assessment_date ? new Date(row.assessment_date).toISOString().split('T')[0] : (row.created_date ? new Date(row.created_date).toISOString().split('T')[0] : ''),
                        assessment_date: row.assessment_date,
                        total_score: row.total_score,
                        totalScore: row.total_score,
                        result: row.result,
                        cutoff_result: row.result,
                        assessed_by: row.assessed_by,
                        examinerName: row.assessed_by,
                        chronoAgeYrs: row.ptn_yearage || 0,
                        chronoAgeMo: (row.ptn_yearage ? row.ptn_yearage * 12 : 0) + (row.ptn_monthage || 0),
                        responses: responsesMap,
                        questionDetails: dtList
                    };


                });




                return callBack(null, formattedResults);
            });
        });
    },

    // Save/Sync Oracle HIS Patients into therapy_patient, therapy_visits, and therapy_visit_details with Transaction Rollback
    saveOraclePatientsData: (dataList, callBack) => {
        let patientList = [];
        let createdBy = '1';
        if (Array.isArray(dataList)) {
            patientList = dataList;
        } else if (dataList && typeof dataList === 'object') {
            patientList = dataList.patientList || dataList.data || dataList.result || [dataList];
            createdBy = dataList.created_by || dataList.createdBy || '1';
        }

        if (!patientList || patientList.length === 0) {
            return callBack(null, { success: 1, message: "No patient records to process" });
        }

        const getPtNo = (p) => (p.pt_no || p.PT_NO || p.mrd_no || p.MRD_NO || p.pt_number || p.patient_no || '').toString().trim();
        const getVscSlno = (p, idx) => (p.vsc_slno || p.VSC_SLNO || p.visit_slno || `V${p.vsn_token || p.VSN_TOKEN || (idx + 1)}`).toString().trim();

        const ptNosList = Array.from(new Set(patientList.map(getPtNo).filter(Boolean)));
        const vscSlnosList = Array.from(new Set(patientList.map((p, idx) => getVscSlno(p, idx)).filter(Boolean)));

        pool.getConnection((err, connection) => {
            if (err) {
                console.error("Error getting database connection:", err);
                return callBack(err);
            }

            connection.beginTransaction((transErr) => {
                if (transErr) {
                    connection.release();
                    console.error("Error starting database transaction:", transErr);
                    return callBack(transErr);
                }

                // 1. Fetch existing patients from DB
                const fetchExistingPts = (cb) => {
                    if (ptNosList.length === 0) return cb(null, []);
                    const checkPtsQuery = "SELECT pt_no FROM therapy_patient WHERE pt_no IN (?)";
                    connection.query(checkPtsQuery, [ptNosList], (eErr, rows) => {
                        if (eErr) return cb(eErr);
                        cb(null, (rows || []).map(r => String(r.pt_no).trim()));
                    });
                };

                // 2. Fetch existing visits from DB
                const fetchExistingVisits = (cb) => {
                    if (vscSlnosList.length === 0) return cb(null, []);
                    const checkVisitsQuery = "SELECT vsc_slno FROM therapy_visits WHERE vsc_slno IN (?)";
                    connection.query(checkVisitsQuery, [vscSlnosList], (eErr, rows) => {
                        if (eErr) return cb(eErr);
                        cb(null, (rows || []).map(r => String(r.vsc_slno).trim()));
                    });
                };

                fetchExistingPts((errPts, existingPtNos) => {
                    if (errPts) {
                        return connection.rollback(() => {
                            connection.release();
                            console.error("Rollback executed! Error checking existing patients:", errPts);
                            return callBack(errPts);
                        });
                    }

                    fetchExistingVisits((errVisits, existingVscSlnos) => {
                        if (errVisits) {
                            return connection.rollback(() => {
                                connection.release();
                                console.error("Rollback executed! Error checking existing visits:", errVisits);
                                return callBack(errVisits);
                            });
                        }

                        const existingPtSet = new Set(existingPtNos);
                        const existingVisitSet = new Set(existingVscSlnos);

                        // Build non-existing patient rows
                        const seenPtSetInBatch = new Set();
                        const patientRows = [];

                        patientList.forEach(p => {
                            const ptNo = getPtNo(p);
                            if (!ptNo || existingPtSet.has(ptNo) || seenPtSetInBatch.has(ptNo)) {
                                return;
                            }
                            seenPtSetInBatch.add(ptNo);

                            const ptName = p.ptc_ptname || p.PTC_PTNAME || p.pt_name || p.PT_NAME || p.patient_name || p.name || 'OPD Patient';
                            let dob = p.ptd_dob || p.PTD_DOB || p.dob || p.DOB || null;
                            if (dob) {
                                try {
                                    dob = new Date(dob).toISOString().split('T')[0];
                                } catch (e) {
                                    dob = null;
                                }
                            }
                            const yearAge = Number(p.ptn_yearage ?? p.PTN_YEARAGE ?? p.year_age ?? p.yearAge ?? 0) || 0;
                            const monthAge = Number(p.ptn_monthage ?? p.PTN_MONTHAGE ?? p.month_age ?? p.monthAge ?? 0) || 0;
                            const dayAge = Number(p.ptn_dayage ?? p.PTN_DAYAGE ?? p.day_age ?? p.dayAge ?? 0) || 0;
                            let sex = (p.ptc_sex || p.PTC_SEX || p.gender || p.sex || 'M').toString().trim().charAt(0).toUpperCase();
                            if (sex === '1' || sex === 'B') sex = 'M';
                            if (sex === '2' || sex === 'G') sex = 'F';

                            const mobile = p.ptc_mobile || p.PTC_MOBILE || p.mobile || p.phone || '';
                            const add1 = p.PATIENT_ADDRESS || p.patient_address || p.ptd_loadd1 || p.PTD_LOADD1 || p.address1 || null;
                            const add2 = p.ptd_loadd2 || p.PTD_LOADD2 || p.address2 || null;
                            const add3 = p.ptd_loadd3 || p.PTD_LOADD3 || p.address3 || null;

                            patientRows.push([
                                ptName,
                                ptNo,
                                dob,
                                yearAge,
                                monthAge,
                                dayAge,
                                sex,
                                mobile,
                                add1,
                                add2,
                                add3,
                                createdBy
                            ]);
                        });

                        // Build non-existing visit rows
                        const seenVisitSetInBatch = new Set();
                        const visitRows = [];

                        patientList.forEach((p, idx) => {
                            const ptNo = getPtNo(p);
                            const vscSlno = getVscSlno(p, idx);
                            if (!ptNo || !vscSlno || existingVisitSet.has(vscSlno) || seenVisitSetInBatch.has(vscSlno)) {
                                return;
                            }
                            seenVisitSetInBatch.add(vscSlno);

                            const vsnToken = Number(p.vsn_token || p.VSN_TOKEN || p.token_no || p.tokenNo || idx + 1) || (idx + 1);
                            let vsdDate = p.vsd_date || p.VSD_DATE || p.visit_date || p.VISIT_DATE || new Date().toISOString().split('T')[0];
                            try {
                                vsdDate = new Date(vsdDate).toISOString().split('T')[0];
                            } catch (e) {
                                vsdDate = new Date().toISOString().split('T')[0];
                            }
                            const doCode = p.do_code || p.DO_CODE || p.doc_code || 'DOC1';
                            const doctorName = p.doctor_name || p.DOCTOR_NAME || p.doc_name || 'General OPD';

                            visitRows.push([
                                vscSlno,
                                ptNo,
                                vsnToken,
                                vsdDate,
                                doCode,
                                doctorName,
                                'Checked-In',
                                0,
                                'None',
                                createdBy
                            ]);
                        });

                        // Build non-existing visit detail rows
                        const detailRows = [];
                        patientList.forEach((p, idx) => {
                            const ptNo = getPtNo(p);
                            const vscSlno = getVscSlno(p, idx);
                            if (!ptNo || !vscSlno || existingVisitSet.has(vscSlno)) {
                                return;
                            }
                            const vsnToken = Number(p.vsn_token || p.VSN_TOKEN || 1) || 1;
                            let vsdDate = p.vsd_date || p.VSD_DATE || new Date().toISOString().split('T')[0];
                            try { vsdDate = new Date(vsdDate).toISOString().split('T')[0]; } catch (e) { }

                            const therapies = p.therapy_type_ids || p.detailsList || p.assignedTherapies || [];
                            if (Array.isArray(therapies) && therapies.length > 0) {
                                therapies.forEach(t => {
                                    const typeId = typeof t === 'object' ? t.therapy_type_id : t;
                                    const emId = typeof t === 'object' ? t.em_id : 1;
                                    const roomId = typeof t === 'object' ? t.room_id : 1;
                                    if (typeId) {
                                        detailRows.push([
                                            vscSlno,
                                            ptNo,
                                            vsnToken,
                                            vsdDate,
                                            'Checked-In',
                                            typeId,
                                            emId || 1,
                                            roomId || 1,
                                            'Pending',
                                            'Oracle HIS Import',
                                            createdBy
                                        ]);
                                    }
                                });
                            }
                        });

                        // If nothing new to insert
                        if (patientRows.length === 0 && visitRows.length === 0 && detailRows.length === 0) {
                            return connection.commit((commitErr) => {
                                if (commitErr) {
                                    return connection.rollback(() => {
                                        connection.release();
                                        console.error("Rollback executed! Error committing transaction:", commitErr);
                                        return callBack(commitErr);
                                    });
                                }
                                connection.release();
                                return callBack(null, {
                                    success: 1,
                                    message: "No new patient or visit records to insert. All records already exist.",
                                    ptCount: 0,
                                    visitCount: 0,
                                    detailCount: 0
                                });
                            });
                        }

                        // Function to handle visits and details insert
                        const insertVisitsAndDetails = () => {
                            const executeDetails = () => {
                                if (detailRows.length > 0) {
                                    const detailQuery = `
                                        INSERT INTO therapy_visit_details
                                        (vsc_slno, pt_no, vsn_token, vsd_date, visit_status, therapy_type_id, em_id, room_id, therapy_status, remarks, created_by)
                                        VALUES ?
                                    `;
                                    connection.query(detailQuery, [detailRows], (err3) => {
                                        if (err3) {
                                            return connection.rollback(() => {
                                                connection.release();
                                                console.error("Rollback executed! Error inserting into therapy_visit_details:", err3);
                                                return callBack(err3);
                                            });
                                        }
                                        commitTx();
                                    });
                                } else {
                                    commitTx();
                                }
                            };

                            const commitTx = () => {
                                connection.commit((commitErr) => {
                                    if (commitErr) {
                                        return connection.rollback(() => {
                                            connection.release();
                                            console.error("Rollback executed! Error committing transaction:", commitErr);
                                            return callBack(commitErr);
                                        });
                                    }
                                    connection.release();
                                    return callBack(null, {
                                        success: 1,
                                        message: `Transaction committed successfully! Saved ${patientRows.length} new patients, ${visitRows.length} new visits, and ${detailRows.length} new visit details.`,
                                        ptCount: patientRows.length,
                                        visitCount: visitRows.length,
                                        detailCount: detailRows.length
                                    });
                                });
                            };

                            if (visitRows.length > 0) {
                                const visitQuery = `
                                    INSERT INTO therapy_visits
                                    (vsc_slno, pt_no, vsn_token, vsd_date, do_code, doctor_name, visit_status, therapy_required, therapy_status, created_by)
                                    VALUES ?
                                `;
                                connection.query(visitQuery, [visitRows], (err2) => {
                                    if (err2) {
                                        return connection.rollback(() => {
                                            connection.release();
                                            console.error("Rollback executed! Error inserting into therapy_visits:", err2);
                                            return callBack(err2);
                                        });
                                    }
                                    executeDetails();
                                });
                            } else {
                                executeDetails();
                            }
                        };

                        // Execute Patients insert if needed
                        if (patientRows.length > 0) {
                            const patientQuery = `
                                INSERT INTO therapy_patient
                                (ptc_ptname, pt_no, ptd_dob, ptn_yearage, ptn_monthage, ptn_dayage, ptc_sex, ptc_mobile, ptd_loadd1, ptd_loadd2, ptd_loadd3, created_by)
                                VALUES ?
                            `;
                            connection.query(patientQuery, [patientRows], (err1) => {
                                if (err1) {
                                    return connection.rollback(() => {
                                        connection.release();
                                        console.error("Rollback executed! Error inserting into therapy_patient:", err1);
                                        return callBack(err1);
                                    });
                                }
                                insertVisitsAndDetails();
                            });
                        } else {
                            insertVisitsAndDetails();
                        }
                    });
                });
            });
        });
    },

    saveGrowthRecord: (data, callBack) => {
        const {
            assignment_id,
            assignmentId,
            pt_no,
            mrdNo,
            age_in_months,
            ageMonths,
            weight_kg,
            weightKg,
            height_cm,
            heightCm,
            head_circumference_cm,
            headCircCm,
            bmi,
            computedBmi,
            weight_percentile,
            height_percentile,
            head_percentile,
            recorded_date,
            date,
            recorded_by,
            notes,
            created_by
        } = data;

        const resolvedPtNo = pt_no || mrdNo || null;
        const resolvedAgeMonths = Number(age_in_months !== undefined ? age_in_months : (ageMonths !== undefined ? ageMonths : 0)) || 0;
        const resolvedWeight = weight_kg !== undefined ? weight_kg : (weightKg !== undefined ? weightKg : null);
        const resolvedHeight = height_cm !== undefined ? height_cm : (heightCm !== undefined ? heightCm : null);
        const resolvedHeadCirc = head_circumference_cm !== undefined ? head_circumference_cm : (headCircCm !== undefined ? headCircCm : null);
        const resolvedBmi = bmi !== undefined ? bmi : (computedBmi !== undefined ? computedBmi : null);
        const resolvedRecordedDate = recorded_date || date || new Date().toISOString().split('T')[0];
        const resolvedRecordedBy = recorded_by || notes || 'Staff';
        const resolvedCreatedBy = created_by || '1';

        const targetGrowthId = data.growth_id || data.id || null;
        const checkSql = targetGrowthId
            ? `SELECT growth_id FROM therapy_growth_records WHERE growth_id = ?`
            : `SELECT growth_id FROM therapy_growth_records WHERE pt_no = ? AND recorded_date = ?`;
        const checkParams = targetGrowthId ? [targetGrowthId] : [resolvedPtNo, resolvedRecordedDate];

        pool.query(checkSql, checkParams, (chkErr, chkRows) => {
            if (!chkErr && chkRows && chkRows.length > 0 && chkRows[0].growth_id) {
                const existingId = chkRows[0].growth_id;
                const updateSql = `UPDATE therapy_growth_records 
                    SET age_in_months = ?, weight_kg = ?, height_cm = ?, head_circumference_cm = ?, bmi = ?, weight_percentile = ?, height_percentile = ?, head_percentile = ?, recorded_by = ?, edited_date = NOW(), edited_by = ?
                    WHERE growth_id = ?`;
                pool.query(updateSql, [
                    resolvedAgeMonths,
                    resolvedWeight,
                    resolvedHeight,
                    resolvedHeadCirc,
                    resolvedBmi,
                    weight_percentile || null,
                    height_percentile || null,
                    head_percentile || null,
                    resolvedRecordedBy,
                    resolvedCreatedBy,
                    existingId
                ], (uErr) => {
                    if (uErr) {
                        console.error("Error updating therapy_growth_records:", uErr);
                        return callBack(uErr);
                    }
                    return callBack(null, { growth_id: existingId, assignment_id: assignment_id || null, isUpdate: true });
                });
                return;
            }

            const doInsert = (finalAssignmentId) => {
                const sql = `INSERT INTO therapy_growth_records 
                    (assignment_id, pt_no, age_in_months, weight_kg, height_cm, head_circumference_cm, bmi, weight_percentile, height_percentile, head_percentile, recorded_date, recorded_by, created_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

                pool.query(
                    sql,
                    [
                        finalAssignmentId,
                        resolvedPtNo,
                        resolvedAgeMonths,
                        resolvedWeight,
                        resolvedHeight,
                        resolvedHeadCirc,
                        resolvedBmi,
                        weight_percentile || null,
                        height_percentile || null,
                        head_percentile || null,
                        resolvedRecordedDate,
                        resolvedRecordedBy,
                        resolvedCreatedBy
                    ],
                    (error, results) => {
                        if (error) {
                            console.error("Error inserting into therapy_growth_records:", error);
                            return callBack(error);
                        }
                        return callBack(null, { growth_id: results.insertId, assignment_id: finalAssignmentId });
                    }
                );
            };

            const directAssignmentId = assignment_id || assignmentId;
            if (directAssignmentId) {
                doInsert(directAssignmentId);
            } else if (resolvedPtNo) {
                const qAssign = `
                    SELECT assignment_id FROM therapy_assignments 
                    WHERE pt_no = ?
                    ORDER BY assignment_id DESC LIMIT 1`;
                pool.query(qAssign, [resolvedPtNo], (err, res) => {
                    if (!err && res && res.length > 0 && res[0].assignment_id) {
                        doInsert(res[0].assignment_id);
                    } else {
                        const createAssignSql = `INSERT INTO therapy_assignments 
                            (pt_no, vsc_slno, do_code, therapy_type_id, em_id, room_id, therapy_required, therapy_status, assignment_date, created_by)
                            VALUES (?, 'GROWTH', 'DOC', 1, 1, 1, 1, 'Completed', CURRENT_DATE(), ?)`;
                        pool.query(createAssignSql, [resolvedPtNo, resolvedCreatedBy], (cErr, cRes) => {
                            if (!cErr && cRes && cRes.insertId) {
                                doInsert(cRes.insertId);
                            } else {
                                console.error("Error creating fallback therapy assignment for growth record:", cErr);
                                return callBack(cErr || new Error("Failed to assign therapy for growth record"));
                            }
                        });
                    }
                });
            } else {
                return callBack(new Error("pt_no or assignment_id is required to record growth data"));
            }
        });
    },

    getGrowthRecordsByPatient: (pt_no, callBack) => {
        const sql = `SELECT 
            g.growth_id,
            g.assignment_id,
            g.pt_no,
            g.age_in_months,
            g.weight_kg,
            g.height_cm,
            g.head_circumference_cm,
            g.bmi,
            g.weight_percentile,
            g.height_percentile,
            g.head_percentile,
            g.recorded_date,
            g.recorded_by,
            g.created_date,
            g.created_by,
            tp.patient_id,
            tp.ptc_ptname AS patient_name,
            tp.ptd_dob,
            tp.edd,
            tp.ptc_sex
        FROM therapy_growth_records g
        LEFT JOIN therapy_patient tp ON (
            CAST(g.pt_no AS CHAR) = CAST(tp.pt_no AS CHAR)
            OR CAST(g.pt_no AS CHAR) = CAST(tp.patient_id AS CHAR)
        )
        WHERE (g.pt_no = ? OR ? IS NULL OR ? = '')
        ORDER BY g.recorded_date ASC, g.growth_id ASC`;

        pool.query(sql, [pt_no || null, pt_no || null, pt_no || null], (error, results) => {
            if (error) {
                console.error("Error fetching growth records by patient:", error);
                return callBack(error);
            }
            return callBack(null, results);
        });
    },

    deleteGrowthRecord: (growth_id, callBack) => {
        const sql = `DELETE FROM therapy_growth_records WHERE growth_id = ?`;
        pool.query(sql, [growth_id], (error, results) => {
            if (error) {
                console.error("Error deleting growth record:", error);
                return callBack(error);
            }
            return callBack(null, results);
        });
    },

    saveParentVitals: (data, callBack) => {
        const { pt_no, mrdNo, mother_height, father_height, created_by } = data;
        const resolvedPtNo = pt_no || mrdNo;
        if (!resolvedPtNo) {
            return callBack(new Error("pt_no is required to save parent vitals"));
        }

        const mHeight = mother_height !== undefined && mother_height !== '' && mother_height !== null ? Number(mother_height) : null;
        const fHeight = father_height !== undefined && father_height !== '' && father_height !== null ? Number(father_height) : null;

        const updateSql = `UPDATE therapy_visits 
            SET mother_height = ?, father_height = ?, edited_date = NOW(), edited_by = ? 
            WHERE pt_no = ? OR CAST(pt_no AS CHAR) = CAST(? AS CHAR)`;
        pool.query(updateSql, [mHeight, fHeight, created_by || 'admin', resolvedPtNo, resolvedPtNo], (uErr, uRes) => {
            if (uErr) {
                console.error("Error updating parent vitals in therapy_visits:", uErr);
                return callBack(uErr);
            }
            return callBack(null, { message: "Parent height values updated successfully", pt_no: resolvedPtNo, affectedRows: uRes?.affectedRows || 0 });
        });
    },

    getParentVitalsByPatient: (pt_no, callBack) => {
        if (!pt_no) return callBack(null, null);
        const sql = `SELECT 
            mother_height, father_height, edited_date, created_date 
            FROM therapy_visits 
            WHERE (pt_no = ? OR CAST(pt_no AS CHAR) = CAST(? AS CHAR))
              AND (mother_height IS NOT NULL OR father_height IS NOT NULL)
            ORDER BY visit_slno DESC LIMIT 1`;
        pool.query(sql, [pt_no, pt_no], (error, results) => {
            if (error) {
                console.error("Error fetching parent vitals from therapy_visits:", error);
                return callBack(error);
            }
            if (results && results.length > 0) {
                return callBack(null, results[0]);
            }
            const fallbackSql = `SELECT mother_height, father_height FROM therapy_visits WHERE (pt_no = ? OR CAST(pt_no AS CHAR) = CAST(? AS CHAR)) ORDER BY visit_slno DESC LIMIT 1`;
            pool.query(fallbackSql, [pt_no, pt_no], (fErr, fRes) => {
                if (!fErr && fRes && fRes.length > 0) {
                    return callBack(null, fRes[0]);
                }
                return callBack(null, null);
            });
        });
    }
};

// Ensure parent height columns exist in therapy_visits table
(() => {
    const alterQueries = [
        "ALTER TABLE therapy_visits ADD COLUMN mother_height DECIMAL(5,2) DEFAULT NULL",
        "ALTER TABLE therapy_visits ADD COLUMN father_height DECIMAL(5,2) DEFAULT NULL"
    ];
    alterQueries.forEach(q => {
        pool.query(q, () => { });
    });
})();



