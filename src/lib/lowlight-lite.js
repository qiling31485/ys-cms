import { createLowlight } from "lowlight";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import css from "highlight.js/lib/languages/css";
import python from "highlight.js/lib/languages/python";
import bash from "highlight.js/lib/languages/bash";
import json from "highlight.js/lib/languages/json";

export function createLowlightLite() {
  return createLowlight({
    javascript: { default: javascript },
    typescript: { default: typescript },
    html: { default: xml },
    css: { default: css },
    python: { default: python },
    bash: { default: bash },
    json: { default: json },
    js: { default: javascript },
    ts: { default: typescript },
    py: { default: python },
    sh: { default: bash },
  });
}
