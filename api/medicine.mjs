// Vercel function. The code is shared with the local server.
import { medicineHandler } from "../server/medicine.mjs";

export default (req, res) => medicineHandler(req, res);
