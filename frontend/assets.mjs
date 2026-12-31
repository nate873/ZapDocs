import sharp from "sharp"
import {mkdir} from "node:fs/promises"
const root="src/assets/"
await mkdir(root+"optimized",{recursive:true})
await sharp(root+"zapdocslogo.png").resize({width:900,withoutEnlargement:true})
  .webp({quality:88}).toFile(root+"optimized/zapdocslogo-900.webp")
