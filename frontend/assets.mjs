import sharp from "sharp"
import {mkdir} from "node:fs/promises"
const root="src/assets/"
await mkdir(root+"optimized",{recursive:true})
for (const file of ["3333","screenshot2","screenshot3","loanscreen","loanscreen2","zapdocslogo"]){
  for(const size of file==="zapdocslogo"?[900]:[480,1280]){
    await sharp(root+file+".png").resize({width:size,withoutEnlargement:true})
      .webp({quality:88}).toFile(root+"optimized/"+file+"-"+size+".webp")
  }
}
