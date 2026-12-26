/**
 * The demo workspace stays in this browser. While it is open, nothing in it reaches the server: its links are made in this browser (see demolinks.ts), and it never asks the AI or sends a file.
 * Saving the user's own projects goes on, because that has nothing to do with the demo.
 */
let on = false;
export const setApart = (demo: boolean) => { on = demo; };
export const apart = () => on;
export const APART_FILE = "This is the demo, so files are not sent anywhere. Try it in a project of your own.";
