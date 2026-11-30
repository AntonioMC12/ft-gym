import {fail} from './community.js';

export const MAX_IMAGE_BYTES=384*1024;
// Only browser-reencoded JPEGs. Never accept SVG/HTML or caller-provided remote URLs.
export function noticeImage(value){
 if(value===null)return null;
 if(typeof value!=='string'||value.length>524288||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))fail('community-image-invalid');
 const encoded=value.slice(23),bytes=Buffer.from(encoded,'base64');
 if(bytes.length>MAX_IMAGE_BYTES||bytes.length<12||bytes.toString('base64')!==encoded||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes.at(-2)!==255||bytes.at(-1)!==217)fail('community-image-invalid');
 return value;
}
