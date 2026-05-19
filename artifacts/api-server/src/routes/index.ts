import { Router, type IRouter } from "express";
import healthRouter from "./health";
import childrenRouter from "./children";
import devicesRouter from "./devices";
import alertsRouter from "./alerts";
import locationsRouter from "./locations";
import geofencesRouter from "./geofences";
import contactsRouter from "./contacts";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(childrenRouter);
router.use(devicesRouter);
router.use(alertsRouter);
router.use(locationsRouter);
router.use(geofencesRouter);
router.use(contactsRouter);
router.use(dashboardRouter);

export default router;
