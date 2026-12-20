// Entry for assets/vendor/three-stage.min.js: the parts of three.js the /3d/ stage uses, tree-shaken into one ES module.
// Rebuild (three pinned): see tools/build-three.sh
export {
  WebGLRenderer, Scene, PerspectiveCamera, Color, FogExp2, Group, Object3D, Mesh, InstancedMesh, Points, Sprite,
  BoxGeometry, CylinderGeometry, SphereGeometry, PlaneGeometry, ConeGeometry, CircleGeometry, TorusGeometry,
  LatheGeometry, ExtrudeGeometry, TubeGeometry, BufferGeometry, BufferAttribute, Shape, CatmullRomCurve3,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, ShaderMaterial, SpriteMaterial,
  SpotLight, PointLight, HemisphereLight, PMREMGenerator, CanvasTexture, Raycaster,
  Vector2, Vector3, Quaternion, Matrix4, MathUtils,
  AdditiveBlending, DoubleSide, BackSide, SRGBColorSpace, ACESFilmicToneMapping, HalfFloatType
} from 'three';
export { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
export { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
export { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
export { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
export { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
export { Reflector } from 'three/examples/jsm/objects/Reflector.js';
