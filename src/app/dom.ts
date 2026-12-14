/** Small DOM helper shared by the app modules. */
export const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel);
