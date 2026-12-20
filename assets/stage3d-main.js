/* /3d/ and /en/3d/ entry */
import { start } from './stage3d.js?v=20261220a';
start().then(api => { window.henrix3d = api; }); // handle for tests and the console
