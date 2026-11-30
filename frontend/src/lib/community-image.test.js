// @vitest-environment happy-dom
import {afterEach,beforeEach,it,expect,vi} from 'vitest'
vi.mock('./media-ingest.js',()=>({decodeImage:vi.fn(),MediaError:class extends Error{constructor(code){super(code);this.code=code}}}))
import {decodeImage} from './media-ingest.js'
import {prepareNoticeImage} from './community-image.js'
import {jpeg,png} from './media-samples.test-util.js'
let close,draw
beforeEach(()=>{close=vi.fn();draw=vi.fn();decodeImage.mockResolvedValue({source:{},width:3000,height:2000,close});vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue({fillRect:vi.fn(),drawImage:draw});vi.spyOn(HTMLCanvasElement.prototype,'toDataURL').mockReturnValue('data:image/jpeg;base64,AAAA')})
afterEach(()=>vi.restoreAllMocks())
it('decodes and reencodes a gallery photo to JPEG, bounds its dimensions and releases it',async()=>{
 const data=await prepareNoticeImage(new File([jpeg()],'camera.jpg'));expect(data).toBe('data:image/jpeg;base64,AAAA');expect(draw.mock.calls[0].slice(1)).toEqual([0,0,1600,1067]);expect(close).toHaveBeenCalledOnce();
});
it('reduces quality and size for a large encoded image',async()=>{
 HTMLCanvasElement.prototype.toDataURL.mockReturnValueOnce('data:image/jpeg;base64,'+'A'.repeat(600000)).mockReturnValueOnce('data:image/jpeg;base64,AAAA');
 await prepareNoticeImage(new File([jpeg()],'photo.jpg'));expect(draw.mock.calls[1].slice(1)).toEqual([0,0,1280,853]);expect(close).toHaveBeenCalledOnce();
});
it('rejects SVG, large headers and input over the byte limit before decoding',async()=>{
 decodeImage.mockClear();for(const file of [new File(['<svg/>'],'unsafe.svg'),new File([png(12000,12000)],'huge.png'),{size:26*1024*1024}])await expect(prepareNoticeImage(file)).rejects.toThrow();expect(decodeImage).not.toHaveBeenCalled();
});
it('releases the decoded photo when encoding fails',async()=>{
 HTMLCanvasElement.prototype.toDataURL.mockImplementation(()=>{throw new Error('canvas failed')});await expect(prepareNoticeImage(new File([jpeg()],'photo.jpg'))).rejects.toThrow();expect(close).toHaveBeenCalledOnce();
});
