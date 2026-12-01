import sys;from PIL import Image,ImageDraw   # grid.py out.png cols width files...
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);F=sys.argv[4:];I=[Image.open(f).convert('RGB') for f in F];h=w*I[0].height//I[0].width;S=Image.new('RGB',(c*w,h*((len(F)+c-1)//c)))
for i,m in enumerate(I): m=m.resize((w,h),1);ImageDraw.Draw(m).text((4,4),F[i][-9:-4],fill='red');S.paste(m,(w*(i%c),h*(i//c)))
S.save(o)
