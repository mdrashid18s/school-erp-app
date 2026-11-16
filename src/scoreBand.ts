import { C } from "./theme";

/** Same colours as the website's results (red under 40, amber under 60, yellow under 80, green from 80). */
export const band = (p: number) => (p < 40 ? C.red : p < 60 ? "#d9822b" : p < 80 ? "#b8960c" : C.teal);
