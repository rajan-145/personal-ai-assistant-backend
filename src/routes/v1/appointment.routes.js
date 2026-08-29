import express from "express";

import {
  createAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointment,
  deleteAppointment,
} from "../../controllers/appointment.controller.js";

import verifyJWT from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.use(verifyJWT);

router.post("/save", createAppointment);

router.get("/list", getAppointments);

router.get("/:appointmentId", getAppointmentById);

router.patch("/:appointmentId", updateAppointment);

router.delete("/:appointmentId", deleteAppointment);

export default router;
