import { Proof } from "@/app/account-pages/proof";
import css from "./again.module.css";
import { Scene } from "./scene";
import scene from "./scene.module.css";

/** Before and after on one link. */
export const Again = () => (
  <Scene time="dawn" className={css.again} id="again">
    <time>The next morning</time>
    <h2 className={scene.title}>Changed it? Record it again.</h2>
    <p className={scene.text}>The link stays the same. It now shows before and after. Drag the line.</p>
    <Proof />
  </Scene>
);
