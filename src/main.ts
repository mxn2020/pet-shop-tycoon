import "./style.css";
import { Game } from "./game";

const root = document.getElementById("app");
if (root) new Game(root);
