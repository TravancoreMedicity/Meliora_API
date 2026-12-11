const router = require("express").Router();
const { checkToken } = require("../../authentication/token_validation");
// const { checkToken } = require("../../authentication/token_validation");
const {
    createTherapyRoom,
    updateTherapyRoom,
    updateStatusOnly,
    getTherapyRooms,
    getTherapyRoomById,
    deleteTherapyRoom
} = require('./therapy_room.controller');

router.post("/", checkToken, createTherapyRoom);
router.patch("/", checkToken, updateTherapyRoom);
router.patch("/status", checkToken, updateStatusOnly);
router.get("/", checkToken, getTherapyRooms);
router.get("/:id", checkToken, getTherapyRoomById);
router.delete("/:id", checkToken, deleteTherapyRoom);

module.exports = router;
