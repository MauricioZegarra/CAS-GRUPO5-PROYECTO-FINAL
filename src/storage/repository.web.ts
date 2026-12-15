// Browser storage, used by the web app
import { browserStorage, createLocalRepository } from "./localStore.ts";

export const repository = createLocalRepository(browserStorage());
