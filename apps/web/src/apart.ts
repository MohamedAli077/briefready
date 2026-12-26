/**
 * The demo workspace stays in this browser. While it is open, nothing in it makes a real link, asks the AI or sends a file.
 * Saving the user's own projects goes on, because that has nothing to do with the demo.
 */
let on = false;
export const setApart = (demo: boolean) => { on = demo; };
export const apart = () => on;
export const APART = "This is the demo, so nothing is sent and no real link is made. In a project of your own, this makes a link for your client.";
export const APART_FILE = "This is the demo, so files are not sent anywhere. Try it in a project of your own.";
