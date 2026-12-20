/* /3d/ and /en/3d/ entry */
import { start } from './stage3d.js?v=20261220b';
start().then(api => { window.henrix3d = api; }); // handle for tests and the console
