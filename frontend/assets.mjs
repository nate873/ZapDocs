import sharp from "sharp"
import samples from "./sample-assets.json" with {type:"json"}
import {createHash} from "node:crypto"
import {mkdir,readFile,readdir} from "node:fs/promises"
// Only reviewed raster samples may accompany the public bundle.
const files=await readdir("public",{recursive:true})
for(const file of files){
  const path=file.replaceAll("\\","/")
  if(/(?:^|\/)\.env|\.(?:docx?|pem|key|sqlite|csv)$/i.test(path))
    throw Error("Private file type in public directory: "+path)
  if(path.startsWith("images/samples/")&&!Object.hasOwn(samples,path.slice("images/samples/".length)))
    throw Error("Unreviewed sample: "+path)
}
for(const [name,digest] of Object.entries(samples)){
  const buffer=await readFile("public/images/samples/"+name)
  if(createHash("sha256").update(buffer).digest("hex")!==digest)throw Error("Sample changed: "+name)
}
const root="src/assets/"
await mkdir(root+"optimized",{recursive:true})
await sharp(root+"zapdocslogo.png").resize({width:900,withoutEnlargement:true})
  .webp({quality:88}).toFile(root+"optimized/zapdocslogo-900.webp")
