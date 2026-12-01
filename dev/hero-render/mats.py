# Materials. Two global dials live in one node group so a frame only has to set numbers.
import bpy, os
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'assets')
_img = {}
def img(name, color=False):
    if name not in _img:
        i = bpy.data.images.load(f'{A}/tex/{name}.jpg', check_existing=True)
        if not color: i.colorspace_settings.name = 'Non-Color'
        _img[name] = i
    return _img[name]

class N:
    """tiny node helper"""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.nt = s.m.node_tree
        s.nt.nodes.clear()
        s.out = s.nt.nodes.new('ShaderNodeOutputMaterial'); s.b = s.nt.nodes.new('ShaderNodeBsdfPrincipled')
        s.nt.links.new(s.b.outputs[0], s.out.inputs[0]); s.set('Specular IOR Level', .3)
    def n(s, t, **k):
        x = s.nt.nodes.new(t)
        for a,b in k.items(): setattr(x,a,b)
        return x
    def set(s, sock, v):
        i = s.b.inputs[sock]
        if hasattr(v,'is_output') or hasattr(v,'links'): s.nt.links.new(v,i)
        else: i.default_value = v
    def link(s, a, b): s.nt.links.new(a,b)
    def attr(s, name, typ='GEOMETRY'):
        x = s.n('ShaderNodeAttribute', attribute_name=name, attribute_type=typ); return x
    def uv(s, scale=1., rot=0):
        a = s.attr('uvw').outputs['Vector']
        mp = s.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,)*3; mp.inputs['Rotation'].default_value[2] = rot
        s.link(a, mp.inputs[0]); return mp.outputs[0]
    def wpos(s, scale=1., rot=0):
        g = s.n('ShaderNodeNewGeometry').outputs['Position']
        mp = s.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,)*3; mp.inputs['Rotation'].default_value[2] = rot
        s.link(g, mp.inputs[0]); return mp.outputs[0]
    def tex(s, name, vec, kinds=('diff','rough','disp')):
        out = []
        for k in kinds:
            t = s.n('ShaderNodeTexImage'); t.image = img(f'{name}_{k}', k == 'diff'); s.link(vec, t.inputs[0]); out.append(t.outputs[0])
        return out
    def noise(s, vec, scale, detail=5, rough=.6, dist=0):
        t = s.n('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail
        t.inputs['Roughness'].default_value = rough; t.inputs['Distortion'].default_value = dist
        s.link(vec, t.inputs['Vector']); return t.outputs[0]
    def ramp(s, x, a, b):
        r = s.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); r.inputs[1].default_value = a; r.inputs[2].default_value = b
        s.link(x, r.inputs[0]); return r.outputs[0]
    def math(s, op, a, b=None, c=None):
        m = s.n('ShaderNodeMath', operation=op)
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if hasattr(v,'links'): s.link(v, m.inputs[i])
            else: m.inputs[i].default_value = v
        return m.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        m = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode, clamp_factor=True)
        for i,v in ((0,f),(6,a),(7,b)):
            if hasattr(v,'links'): s.link(v, m.inputs[i])
            elif i == 0: m.inputs[0].default_value = v
            else: m.inputs[i].default_value = (*v,1) if len(v) == 3 else v
        return m.outputs[2]
    def fmix(s, f, a, b):
        m = s.n('ShaderNodeMix', data_type='FLOAT', clamp_factor=True)
        for i,v in ((0,f),(2,a),(3,b)):
            if hasattr(v,'links'): s.link(v, m.inputs[i])
            else: m.inputs[i].default_value = v
        return m.outputs[0]
    def hsv(s, col, h=.5, sat=1, v=1):
        x = s.n('ShaderNodeHueSaturation')
        for k,val in (('Hue',h),('Saturation',sat),('Value',v)):
            if hasattr(val,'links'): s.link(val, x.inputs[k])
            else: x.inputs[k].default_value = val
        s.link(col, x.inputs['Color']); return x.outputs[0]
    def bump(s, h, strength=.5, dist=.02):
        x = s.n('ShaderNodeBump'); x.inputs['Strength'].default_value = strength; x.inputs['Distance'].default_value = dist
        s.link(h, x.inputs['Height']); s.link(x.outputs[0], s.b.inputs['Normal']); return x
    def glob(s, name):
        x = s.n('ShaderNodeValue'); x.label = 'G_'+name; x.name = 'G_'+name; return x.outputs[0]

def set_global(name, v):
    for m in bpy.data.materials:
        if m.node_tree:
            n = m.node_tree.nodes.get('G_'+name)
            if n: n.outputs[0].default_value = v

def add_haze():
    """aerial perspective inside every surface shader: camera rays only, respects leaf cut-outs"""
    for m in bpy.data.materials:
        nt = m.node_tree
        if not nt or nt.nodes.get('G_hzL') or m.name == 'glow': continue
        outs = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.inputs[0].links]
        if not outs: continue
        src = outs[0].inputs[0].links[0].from_socket; L = nt.links.new
        def mth(op,a,b):
            n = nt.nodes.new('ShaderNodeMath'); n.operation = op
            for i,v in enumerate((a,b)):
                if hasattr(v,'links'): L(v,n.inputs[i])
                elif v is not None: n.inputs[i].default_value = v
            return n.outputs[0]
        v = nt.nodes.new('ShaderNodeValue'); v.name = 'G_hzL'; v.outputs[0].default_value = 2000
        cd = nt.nodes.new('ShaderNodeCameraData'); d = mth('MAXIMUM',mth('SUBTRACT',cd.outputs['View Distance'],25.),0.)
        f = mth('MINIMUM',mth('SUBTRACT',1.,mth('EXPONENT',mth('DIVIDE',mth('MULTIPLY',d,-1.),v.outputs[0]),None)),.96)
        lp = nt.nodes.new('ShaderNodeLightPath'); f = mth('MULTIPLY',f,lp.outputs['Is Camera Ray'])
        for n in nt.nodes:
            if n.type in ('GROUP','BSDF_PRINCIPLED') and 'Alpha' in n.inputs and n.inputs['Alpha'].links: f = mth('MULTIPLY',f,n.inputs['Alpha'].links[0].from_socket); break
        e = nt.nodes.new('ShaderNodeEmission'); c = nt.nodes.new('ShaderNodeCombineColor')
        for i,k in enumerate('rgb'):
            q = nt.nodes.new('ShaderNodeValue'); q.name = 'G_hz'+k; q.outputs[0].default_value = .2; L(q.outputs[0],c.inputs[i])
        L(c.outputs[0],e.inputs[0]); mx = nt.nodes.new('ShaderNodeMixShader'); L(f,mx.inputs[0]); L(src,mx.inputs[1]); L(e.outputs[0],mx.inputs[2]); L(mx.outputs[0],outs[0].inputs[0])

MAT = {}
def build():
    def std(name, t, scale, bump=.5, dist=.01, sat=1, val=1, vec='uv', tint=True, rot=0, rough=None, hue=.5):
        x = N(name); v = x.uv(scale,rot) if vec == 'uv' else x.wpos(scale,rot)
        d,r,h = x.tex(t, v)
        c = x.hsv(d, hue, sat, val)
        if tint: c = x.mix(1., c, x.attr('Col').outputs['Color'], 'MULTIPLY')
        x.set('Base Color', c)
        x.set('Roughness', r if rough is None else rough); x.bump(h, bump, dist); MAT[name] = x.m; return x, c, h
    # --- lumber: plywood grain stretched along the board, pale douglas fir
    x = N('lumber'); v = x.uv(1.); mp = x.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.35,1.6,1); x.link(v, mp.inputs[0])
    d,r,h = x.tex('plywood', mp.outputs[0]); c = x.hsv(d, .498, .50, 1.75); c = x.mix(1., c, x.attr('Col').outputs['Color'], 'MULTIPLY')
    n = x.noise(x.uv(1.), 3.); c = x.mix(x.math('MULTIPLY', n, .22), c, (.33,.255,.18))
    x.set('Base Color', c); x.set('Roughness', .75); x.bump(h,.3,.004); MAT['lumber'] = x.m
    # --- OSB sheathing
    x,_,_ = std('osb','oriented_strand_board',.45,.4,.004,.95,.95)
    # --- house wrap / felt
    x = N('felt'); n = x.noise(x.uv(1.),2.5); x.set('Base Color', x.mix(n,(.035,.035,.038),(.09,.09,.09))); x.set('Roughness',.8); MAT['felt'] = x.m
    x = N('wrap'); v = x.uv(1.); sv = x.n('ShaderNodeSeparateXYZ'); x.link(v,sv.inputs[0]); oi = x.n('ShaderNodeObjectInfo').outputs['Random']; n = x.noise(v,1.1,5,.6,.4); n2 = x.noise(v,9.,4)
    up = x.n('ShaderNodeSeparateXYZ'); x.link(x.n('ShaderNodeNewGeometry').outputs['Position'],up.inputs[0]); lap = x.math('FRACT',x.math('DIVIDE',x.math('ADD',up.outputs[2],x.math('MULTIPLY',x.noise(v,.6,2),.10)),.93)); seam = x.math('SUBTRACT',1.,x.ramp(lap,.0,.035)); tape = x.math('MULTIPLY',x.ramp(lap,.30,.31),x.math('SUBTRACT',1.,x.ramp(lap,.375,.385))); tape = x.math('MULTIPLY',tape,x.ramp(n,.50,.52))
    c = x.mix(n,(.36,.365,.365),(.50,.505,.50)); c = x.mix(x.math('MULTIPLY',n2,.25),c,(.30,.285,.255)); c = x.mix(x.math('MULTIPLY',seam,.45),c,(.16,.16,.16)); c = x.mix(x.math('MULTIPLY',tape,.7),c,(.20,.23,.22)); x.set('Base Color',c); x.set('Roughness',.5)
    mp = x.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.,1.,.35); x.link(x.wpos(1.),mp.inputs[0]); x.bump(x.math('ADD',x.math('MULTIPLY',x.noise(mp.outputs[0],2.6,5,.55,1.2),1.5),x.math('MULTIPLY',lap,.15)),.75,.05); MAT['wrap'] = x.m
    # --- stucco with object tint, hand trowel bump, weather streaks near the ground
    x = N('stucco'); tint = x.attr('tint','OBJECT').outputs['Color']; n1 = x.noise(x.uv(1.),.7,4); n2 = x.noise(x.uv(1.),45,4)
    c = x.mix(x.ramp(n1,.3,.8), tint, x.mix(1.,tint,(.86,.84,.81),'MULTIPLY')); c = x.mix(x.math('MULTIPLY',n2,.18), c, (.3,.27,.24))
    x.set('Base Color', c); x.set('Roughness',.92); x.set('Specular IOR Level',.15)
    x.bump(x.math('ADD', x.noise(x.uv(1.),60,3), x.math('MULTIPLY', x.noise(x.uv(1.),9,3), .8)),.5,.012); MAT['stucco'] = x.m
    # --- clay tile: per tile tint in Col, plus mottling and soot-free lime bloom
    x = N('tile'); n = x.noise(x.uv(1.),6.,5); n2 = x.noise(x.uv(1.),1.1,4)
    c = x.mix(1., x.mix(x.ramp(n,.25,.75),(.185,.092,.060),(.345,.195,.130)), x.attr('Col').outputs['Color'],'MULTIPLY'); c = x.mix(1., c, x.attr('roof','OBJECT').outputs['Color'],'MULTIPLY')
    c = x.mix(x.math('MULTIPLY',x.ramp(n2,.5,.85),.35), c, (.42,.33,.26)); x.set('Base Color',c); x.set('Roughness',.82); x.bump(x.noise(x.uv(1.),50,3),.35,.005); MAT['tile'] = x.m
    x,c,h = std('concrete','brushed_concrete',.35,.35,.004,.5,1.50); P = x.wpos(1.); dirt = x.ramp(x.noise(P,.45,8,.7,.5),.44,.66); c = x.mix(x.math('MULTIPLY',dirt,.55), c, (.20,.168,.13)); c = x.mix(x.math('MULTIPLY',x.ramp(x.noise(P,2.4,7,.7),.52,.72),.35), c, (.12,.11,.10)); x.set('Base Color',c)
    std('newconcrete','gravel_concrete',.4,.2,.003,.25,.98)
    # cmu garden walls: soot fades with dial
    x = N('cmu'); v = x.uv(1.); br = x.n('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = .4; br.inputs['Row Height'].default_value = .2
    br.inputs['Mortar Size'].default_value = .008; br.inputs['Color1'].default_value = (.33,.29,.25,1); br.inputs['Color2'].default_value = (.39,.35,.30,1); br.inputs['Mortar'].default_value = (.36,.34,.31,1); x.link(v, br.inputs[0])
    mp = x.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (2.6,.22,1); x.link(v,mp.inputs[0]); streak = x.noise(mp.outputs[0],1.,7,.62); blot = x.noise(x.uv(1.),.35,6,.6)
    sy = x.n('ShaderNodeSeparateXYZ'); x.link(v,sy.inputs[0]); oi = x.n('ShaderNodeObjectInfo').outputs['Random']
    soot = x.math('MULTIPLY', x.ramp(x.math('ADD',x.math('MULTIPLY',streak,.65),x.math('MULTIPLY',blot,.55)),.53,.74), x.fmix(x.glob('burn'),.42,1.))
    base = x.mix(oi,(.30,.265,.225),(.46,.42,.36)); c = x.mix(.55,base,br.outputs[0]); c = x.mix(x.math('MULTIPLY',soot,.80), c, (.035,.032,.030))
    c = x.mix(x.math('MULTIPLY',x.ramp(x.noise(x.uv(1.),3.,7,.7),.45,.75),.35), c, (.17,.145,.12)); c = x.mix(x.math('MULTIPLY',x.noise(x.uv(1.),30,4),.25), c, (.22,.2,.18)); big = x.noise(x.uv(1.),.55,8,.68,.8); c = x.mix(x.math('MULTIPLY',x.ramp(big,.46,.62),.50), c, (.150,.128,.104)); pale = x.ramp(x.noise(x.uv(1.),1.3,7,.7,.3),.56,.68); c = x.mix(x.math('MULTIPLY',pale,.35), c, (.50,.475,.43))
    d_c,r_c,h_c = x.tex('brushed_concrete',x.uv(.5,.2)); c = x.mix(.55,c,x.mix(1.,c,x.hsv(d_c,.5,.5,1.9),'MULTIPLY'))
    foot = x.math('SUBTRACT',1.,x.ramp(x.math('ADD',sy.outputs[1],x.math('MULTIPLY',x.noise(x.uv(1.),1.1,6,.65),.55)),-.85,.05)); c = x.mix(x.math('MULTIPLY',foot,.55), c, (.105,.085,.066))
    jt = x.math('ABSOLUTE',x.math('SUBTRACT',x.math('FRACT',x.math('DIVIDE',sy.outputs[0],3.05)),.5)); jn = x.math('SUBTRACT',1.,x.ramp(jt,.002,.006)); ck = x.math('ABSOLUTE',x.math('SUBTRACT',x.noise(x.uv(1.),.9,6,.7,1.6),.5)); ck = x.math('MULTIPLY',x.math('SUBTRACT',1.,x.ramp(ck,.0,.006)),x.ramp(big,.50,.60)); dk = x.math('MAXIMUM',jn,ck); c = x.mix(x.math('MULTIPLY',dk,.75), c, (.06,.055,.05)); c = x.hsv(c,.5,.85,.80)
    x.set('Base Color',c); x.set('Roughness',.95); x.bump(x.math('ADD',x.math('ADD',br.outputs[1],x.math('MULTIPLY',h_c,-.8)),x.math('ADD',x.math('MULTIPLY',x.noise(x.uv(1.),40,3),-.3),x.math('MULTIPLY',dk,1.5))),.55,-.012); MAT['cmu'] = x.m
    # --- sooty brick chimney
    x = N('brick'); n = x.noise(x.uv(1.),14.,5); c = x.mix(1., x.mix(n,(.080,.057,.048),(.150,.108,.092)), x.attr('Col').outputs['Color'],'MULTIPLY'); x.set('Roughness',.92); x.bump(x.noise(x.uv(1.),60,4),.5,.006); MAT['brick'] = x.m
    P = x.wpos(1.); s = x.ramp(x.noise(P,.9,6,.65),.40,.62); c2 = x.mix(x.math('MULTIPLY',s,.90), c, (.026,.024,.022)); lime = x.ramp(x.noise(P,1.9,6,.7),.56,.72)
    x.set('Base Color', x.mix(x.math('MULTIPLY',lime,.45), c2, (.40,.375,.35)))
    x = N('mortar'); n = x.noise(x.wpos(1.),5.,6,.7); x.set('Base Color', x.mix(1., x.mix(x.ramp(x.noise(x.wpos(1.),1.4,6,.7),.35,.65),(.045,.042,.040),x.mix(n,(.09,.086,.08),(.21,.197,.182))), x.attr('Col').outputs['Color'],'MULTIPLY')); x.set('Roughness',.95); x.bump(n,.5,.02); MAT['mortar'] = x.m
    # --- asphalt with ash film
    x = N('asphalt'); w = x.wpos(.22); d,r,h = x.tex('asphalt_02', w); d2 = x.tex('asphalt_04', x.wpos(.06,.6),('diff',))[0]
    c = x.mix(.5, x.hsv(d,.5,.4,.75), x.hsv(d2,.5,.3,.42)); patch = x.ramp(x.noise(x.wpos(1.),.09,5),.42,.62); c = x.mix(x.math('MULTIPLY',patch,.35), c, (.045,.045,.047))
    c = x.mix(x.ramp(x.attr('Col').outputs['Fac'],.0,1.), c, x.mix(.55,c,(.02,.02,.02)))
    ash = x.math('MULTIPLY', x.ramp(x.noise(x.wpos(1.),.35,9,.75),.40,.70), x.glob('burn')); edge = x.attr('uvw').outputs['Vector']
    sx = x.n('ShaderNodeSeparateXYZ'); x.link(edge, sx.inputs[0]); e = x.ramp(x.math('ABSOLUTE',sx.outputs[0]),2.,5.)
    c = x.mix(x.math('MULTIPLY',ash,x.math('ADD',x.math('MULTIPLY',e,.62),.10)), c, (.25,.243,.236)); x.set('Base Color',c); x.set('Roughness',x.fmix(.5,r,.85)); x.bump(h,.4,.01); MAT['asphalt'] = x.m
    # --- lot ground. Per object dials: u_soil (cleared), u_green (planted). Starts burned.
    x = N('lot'); P = x.wpos(1.)
    d0,r0,h0 = x.tex('burned_ground_01', x.wpos(.33)); d1,r1,h1 = x.tex('brown_mud_dry', x.wpos(.28,.5)); d2 = x.tex('dry_ground_rocks', x.wpos(.22,1.1),('diff',))[0]; g0,_,hg = x.tex('leafy_grass', x.wpos(.3,.3)); mulch = x.tex('bark_brown_02', x.wpos(.5),('diff',))[0]
    ashn = x.ramp(x.noise(P,.45,9,.75,.4),.42,.66); burned = x.mix(x.math('MULTIPLY',ashn,.42), x.mix(.35,x.hsv(d0,.5,.6,.85),(.12,.095,.075)), (.36,.35,.34)); straw = x.ramp(x.noise(P,.16,5),.55,.66)
    burned = x.mix(x.math('MULTIPLY',x.ramp(x.noise(P,.11,8,.7,.5),.48,.60),.72), burned, (.035,.031,.028)); burned = x.mix(x.math('MULTIPLY',straw,.4), burned, x.mix(.5,x.hsv(g0,.45,.6,.5),(.14,.10,.055)))
    soil = x.mix(x.ramp(x.noise(P,.13,7,.65,.4),.40,.60), x.hsv(d1,.505,.58,.72), x.hsv(d2,.5,.5,.46)); soil = x.mix(x.math('MULTIPLY',x.ramp(x.noise(P,.5,9,.75,.6),.45,.7),.5), soil, (.085,.066,.048)); wv = x.n('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = .55; wv.inputs['Distortion'].default_value = 9.; wv.inputs['Detail'].default_value = 3.; x.link(P,wv.inputs['Vector']); soil = x.mix(x.math('MULTIPLY',x.ramp(wv.outputs[1],.72,.95),.28), soil, (.10,.07,.045))
    loc = x.n('ShaderNodeSeparateXYZ'); x.link(x.uv(1.),loc.inputs[0]); rnd = x.n('ShaderNodeObjectInfo').outputs['Random']; ruts = None
    for ax,off_,wob in ((1,4.6,5.5),(0,-13.,4.),(1,-3.2,9.)):
        pos = x.math('ADD',x.math('ADD',loc.outputs[ax],off_),x.math('MULTIPLY',x.math('SUBTRACT',x.noise(x.uv(1.),.045+.01*off_/5,2,.4),x.math('ADD',.35,x.math('MULTIPLY',rnd,.3))),wob*2)); d_ = x.math('ABSOLUTE',x.math('SUBTRACT',x.math('ABSOLUTE',pos),.88)); k_ = x.math('SUBTRACT',1.,x.ramp(d_,.10,.30)); ruts = k_ if ruts is None else x.math('MAXIMUM',ruts,k_)
    ruts = x.math('MULTIPLY',ruts,x.ramp(x.noise(P,.5,5),.34,.55)); cl = x.n('ShaderNodeTexWave'); cl.inputs['Scale'].default_value = 1.5; cl.inputs['Distortion'].default_value = 3.; x.link(x.uv(1.),cl.inputs['Vector'])
    damp = x.ramp(x.noise(P,.17,7,.6,.5),.50,.60); soil = x.mix(x.math('MULTIPLY',damp,.62), soil, x.hsv(soil,.5,1.1,.42)); soil = x.mix(x.math('MULTIPLY',ruts,x.fmix(cl.outputs[1],.45,.8)), soil, (.060,.046,.034)); soil = x.mix(x.math('MULTIPLY',x.ramp(x.noise(P,7.,3),.66,.72),.6), soil, (.34,.31,.27))
    lawn = x.mix(.5, x.hsv(g0,.53,.9,.60), (.055,.088,.024)); lawn = x.mix(x.math('MULTIPLY',x.ramp(x.noise(P,.8,7,.7),.4,.7),.45), lawn, (.10,.10,.04))
    bed = x.mix(x.noise(P,6.,4), x.hsv(d2,.5,.55,.30), x.hsv(d1,.49,.6,.5)); lawnmask = x.attr('Col').outputs['Fac']; nzs = x.n('ShaderNodeSeparateXYZ'); x.link(x.n('ShaderNodeNewGeometry').outputs['True Normal'], nzs.inputs[0]); flatm = x.ramp(nzs.outputs[2],.55,.85); green = x.mix(flatm, (.30,.27,.235), x.mix(lawnmask, bed, lawn))
    us = x.attr('u_soil','OBJECT').outputs['Fac']; ug = x.attr('u_green','OBJECT').outputs['Fac']; pn = x.noise(P,.35,6,.65)
    f1 = x.ramp(x.math('SUBTRACT', x.math('MULTIPLY',us,1.5), pn), .0,.22); f2 = x.ramp(x.math('SUBTRACT', x.math('MULTIPLY',ug,1.5), x.noise(P,1.1,6,.7)), .0,.25)
    x.set('Base Color', x.mix(f2, x.mix(f1,burned,soil), green)); x.set('Roughness',x.fmix(x.math('MULTIPLY',x.math('MULTIPLY',damp,f1),x.math('SUBTRACT',1.,f2)),.95,.62)); x.set('Specular IOR Level',.16); x.bump(x.fmix(f2,x.fmix(f1,h0,x.math('SUBTRACT',x.math('ADD',h1,x.math('MULTIPLY',x.noise(P,1.6,6),1.2)),x.math('MULTIPLY',ruts,x.fmix(cl.outputs[1],.9,1.6)))),hg),.95,.06); MAT['lot'] = x.m
    # --- wild terrain: burned chaparral to spring green
    x = N('terrain'); P = x.wpos(1.); d0,r0,h0 = x.tex('burned_ground_01', x.wpos(.11)); d1,_,h1 = x.tex('dirt_aerial_02', x.wpos(.028,.4)); d2 = x.tex('aerial_ground_rock', x.wpos(.05,1.),('diff',))[0]; g = x.tex('aerial_grass_rock', x.wpos(.04,.2),('diff',))[0]
    m1 = x.ramp(x.noise(P,.035,8,.62,.3),.46,.68); char = x.mix(.6,x.hsv(d0,.5,.6,.5),(.04,.035,.031)); bare = x.mix(.5,x.hsv(d1,.5,.50,.46),x.hsv(d2,.5,.6,.42)); ashp = x.ramp(x.noise(P,.11,7,.7),.56,.74)
    burned = x.mix(m1,char,bare); burned = x.mix(x.math('MULTIPLY',ashp,.45), burned, (.27,.26,.25))
    grass = x.mix(x.ramp(x.noise(P,.05,8,.6),.35,.68), x.mix(.7,x.hsv(g,.515,.5,.4),(.058,.060,.030)), (.155,.125,.066)); grass = x.mix(x.math('MULTIPLY',x.ramp(x.noise(P,.35,6),.5,.8),.6), grass, (.03,.045,.016))
    f = x.ramp(x.math('SUBTRACT', x.math('MULTIPLY',x.glob('green'),1.45), x.noise(P,.06,9,.68)), 0,.2)
    x.set('Base Color', x.mix(f,burned,grass)); x.set('Roughness',.97); x.set('Specular IOR Level',.05); x.bump(x.math('ADD',h0,x.math('MULTIPLY',x.noise(P,.4,6),2.)),1.,.25); MAT['terrain'] = x.m
    # --- ocean
    x = N('ocean'); x.set('Base Color',(.012,.03,.04,1)); mp = x.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.0012,.0032,1.); mp.inputs['Rotation'].default_value[2] = .25; x.link(x.wpos(1.),mp.inputs[0]); lane = x.ramp(x.noise(mp.outputs[0],1.,7,.62,.7),.40,.66); x.set('Roughness',x.fmix(lane,.19,.25)); x.set('Specular IOR Level',.5); x.bump(x.noise(x.wpos(1.),.02,9,.75),x.fmix(lane,.35,.65) if False else .5,14.); MAT['ocean'] = x.m
    x = N('pool'); x.set('Base Color', x.mix(x.glob('burn'),(.03,.20,.24),(.022,.026,.022))); x.set('Roughness',x.fmix(x.glob('burn'),.05,.35)); x.bump(x.noise(x.wpos(1.),2.5,3),.15,.03); MAT['pool'] = x.m
    # --- ash bed and debris: colour from Col, white ash settles on upward faces
    x = N('debris'); col = x.attr('Col').outputs['Color']; nz = x.n('ShaderNodeSeparateXYZ'); x.link(x.n('ShaderNodeNewGeometry').outputs['Normal'], nz.inputs[0])
    n = x.noise(x.uv(1.),9.,6,.65); c = x.mix(x.math('MULTIPLY',n,.55), col, x.mix(1.,col,(.35,.33,.32),'MULTIPLY'))
    dust = x.math('MULTIPLY', x.ramp(nz.outputs[2],.35,1.), x.ramp(x.noise(x.wpos(1.),2.3,6,.7),.38,.62)); c = x.mix(x.math('MULTIPLY',dust,.55), c, (.47,.46,.455))
    x.set('Base Color',c); x.set('Roughness',.96); x.set('Specular IOR Level',.08); x.bump(x.noise(x.uv(1.),35,5),.6,.02); MAT['debris'] = x.m
    x = N('ash'); P = x.wpos(1.); d0,r0,h0 = x.tex('burned_ground_01', x.wpos(.45)); d1,_,h1 = x.tex('rubble', x.wpos(.6,.7)); d2 = x.tex('concrete_debris', x.wpos(.5,.2),('diff',))[0]
    n1 = x.noise(P,.55,8,.7,.5); n2 = x.noise(P,1.9,7,.72,.3); grey = x.mix(.6, x.hsv(d1,.5,.22,.72), x.mix(n2,(.235,.225,.212),(.54,.525,.505)))
    c = x.mix(x.ramp(n1,.44,.60), x.mix(.5,x.hsv(d0,.5,.3,.42),(.035,.033,.032)), grey); rustn = x.ramp(x.noise(P,.8,6,.65,.8),.58,.70); c = x.mix(x.math('MULTIPLY',rustn,.5), c, (.17,.085,.045)); c = x.mix(x.math('MULTIPLY',x.ramp(n2,.56,.72),.75), c, (.60,.585,.565))
    x.set('Base Color',c); x.set('Roughness',1.); x.set('Specular IOR Level',.03); x.bump(x.math('ADD',h1,x.math('MULTIPLY',n2,2.)),1.,.07); MAT['ash'] = x.m
    x = N('husk'); n = x.noise(x.wpos(1.),3.,6,.7); x.set('Base Color', x.mix(x.ramp(n,.35,.65),(.030,.022,.019),(.150,.105,.078))); x.set('Roughness',.85); x.bump(x.noise(x.wpos(1.),6.,4),.5,.03); MAT['husk'] = x.m
    x = N('rust'); n = x.noise(x.uv(1.),5,6,.7); x.set('Base Color', x.mix(x.ramp(n,.3,.7),(.055,.033,.024),(.15,.085,.055))); x.set('Roughness',.85); x.set('Metallic',.25); MAT['rust'] = x.m
    x = N('char'); n = x.noise(x.wpos(1.),7,6,.7); x.set('Base Color', x.mix(x.ramp(n,.45,.85),(.014,.013,.012),(.13,.125,.12))); x.set('Roughness',.75); x.bump(x.noise(x.wpos(1.),18,4),.8,.02); MAT['char'] = x.m
    # --- trim, glass, metal
    def flat(name, c, r=.5, metal=0, n_amt=.12):
        y = N(name); n = y.noise(y.uv(1.),4.,5); y.set('Base Color', y.mix(y.math('MULTIPLY',n,n_amt*2), c, tuple(k*.55 for k in c))); y.set('Roughness',r); y.set('Metallic',metal); MAT[name] = y.m; return y
    flat('white',(.72,.71,.68),.45); flat('bronze',(.035,.03,.026),.4); flat('darkwood',(.085,.045,.025),.6,0,.25); flat('gutter',(.16,.12,.09),.45,.2); flat('galv',(.45,.46,.47),.4,.8)
    flat('blue',(.045,.095,.17),.45); flat('wire',(.015,.015,.015),.95); flat('orange',(.75,.16,.03),.6); flat('dumpster',(.035,.048,.042),.55,0,.3); flat('drywall',(.72,.68,.60),.9); flat('curtain',(.70,.62,.50),.95); flat('polewood',(.12,.085,.06),.85,0,.4); flat('paint',(.75,.75,.72),.6); flat('furn',(.16,.10,.06),.7)
    flat('carred',(.22,.01,.01),.3); flat('carblue',(.03,.06,.13),.2,.2); flat('carwhite',(.65,.66,.67),.25); flat('cardark',(.03,.035,.045),.22); flat('carsilver',(.32,.33,.35),.28,.5); flat('tyre',(.015,.015,.015),.8); flat('garage',(.60,.55,.47),.5,0,.08); flat('screen',(.018,.045,.030),.8,0,.5); flat('tarp',(.035,.085,.17),.5,0,.3); flat('plastic',(.55,.57,.58),.35); flat('fence',(.23,.135,.075),.8,0,.35)
    x = N('glass'); x.set('Base Color',(.02,.025,.028,1)); x.set('Roughness',.03); x.set('Specular IOR Level',.6); tr = x.n('ShaderNodeBsdfTransparent'); mx = x.n('ShaderNodeMixShader'); mx.inputs[0].default_value = .78
    x.link(x.b.outputs[0],mx.inputs[1]); x.link(tr.outputs[0],mx.inputs[2]); x.link(mx.outputs[0],x.out.inputs[0]); MAT['glass'] = x.m
    x = N('carglass'); x.set('Base Color',(.01,.012,.014,1)); x.set('Roughness',.05); x.set('Specular IOR Level',.7); MAT['carglass'] = x.m
    x = N('glow'); e = x.n('ShaderNodeEmission'); e.inputs[0].default_value = (1.,.66,.36,1); x.link(x.math('MULTIPLY', x.attr('lit','OBJECT').outputs['Fac'], x.attr('Col').outputs['Fac']), e.inputs[1]); x.link(e.outputs[0],x.out.inputs[0]); MAT['glow'] = x.m
    # --- plants made here
    x = N('palmleaf'); sc = x.glob('palm'); n = x.noise(x.uv(1.),3.); dead = x.attr('Col').outputs['Fac']; live = x.mix(n,(.07,.105,.03),(.12,.16,.05)); brown = x.mix(n,(.075,.048,.026),(.165,.115,.066))
    x.set('Base Color', x.mix(x.math('MULTIPLY',sc,x.math('SUBTRACT',1.,dead)), brown, live)); x.set('Roughness',.6); MAT['palmleaf'] = x.m
    x = N('palmtrunk'); d,r,h = x.tex('palm_tree_bark', x.uv(.8)); sx = x.n('ShaderNodeSeparateXYZ'); x.link(x.uv(1.), sx.inputs[0])
    c = x.hsv(d,.5,.6,.55); x.set('Base Color', x.mix(x.math('MULTIPLY',x.glob('burn'),x.ramp(sx.outputs[1],13.,5.)), c, (.018,.016,.015))); x.set('Roughness',.9); x.bump(h,.8,.03); MAT['palmtrunk'] = x.m
    return MAT
