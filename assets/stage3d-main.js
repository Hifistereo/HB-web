/* /3d/ and /en/3d/ entry */
import { start } from './stage3d.js?v=20261220c';
start({ onStart: api => { window.henrix3d = api; } }); // handle for tests and the console
