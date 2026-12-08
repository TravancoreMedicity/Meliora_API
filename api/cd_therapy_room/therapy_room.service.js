const { pool } = require('../../config/database');

module.exports = {
    createTherapyRoom: (data, callBack) => {
        pool.query(
            `INSERT INTO therapy_rooms 
            (room_number, room_name, room_status, created_by, edited_by)
            VALUES (?, ?, ?, ?, ?)`,
            [
                data.room_number,
                data.room_name,
                data.room_status !== undefined ? data.room_status : 1,
                data.created_by || 1,
                data.edited_by || 1
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    checkInsertVal: (data, callBack) => {
        pool.query(
            `SELECT room_id, room_number FROM therapy_rooms WHERE room_number = ?`,
            [data.room_number],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    checkUpdateVal: (data, callBack) => {
        pool.query(
            `SELECT room_id, room_number FROM therapy_rooms WHERE room_number = ? AND room_id != ?`,
            [
                data.room_number,
                data.room_id
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    updateTherapyRoom: (data, callBack) => {
        pool.query(
            `UPDATE therapy_rooms 
            SET room_number = ?,
                room_name = ?,
                room_status = ?,
                edited_by = ?,
                edited_date = CURRENT_TIMESTAMP
            WHERE room_id = ?`,
            [
                data.room_number,
                data.room_name,
                data.room_status,
                data.edited_by || 1,
                data.room_id
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    updateRoomStatus: (data, callBack) => {
        pool.query(
            `UPDATE therapy_rooms 
            SET room_status = ?,
                edited_by = ?,
                edited_date = CURRENT_TIMESTAMP
            WHERE room_id = ?`,
            [
                data.room_status,
                data.edited_by || 1,
                data.room_id
            ],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getTherapyRooms: (callBack) => {
        pool.query(
            `SELECT 
                room_id,
                room_number,
                room_name,
                room_status,
                created_date,
                created_by,
                edited_by,
                edited_date
            FROM therapy_rooms 
            ORDER BY room_number ASC`,
            [],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    },

    getTherapyRoomById: (id, callBack) => {
        pool.query(
            `SELECT 
                room_id,
                room_number,
                room_name,
                room_status,
                created_date,
                created_by,
                edited_by,
                edited_date
            FROM therapy_rooms 
            WHERE room_id = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results[0]);
            }
        );
    },

    deleteTherapyRoom: (id, callBack) => {
        pool.query(
            `DELETE FROM therapy_rooms WHERE room_id = ?`,
            [id],
            (error, results) => {
                if (error) {
                    return callBack(error);
                }
                return callBack(null, results);
            }
        );
    }
};
