import bpy, json, sys, bmesh, math
import numpy as np
from mathutils import Vector, Matrix
A='/home/claude/assets-mh/'
OUT='/home/claude/site2/assets/hand.glb'
V=[];F=[];g=None
for l in open(A+'base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='g': g=p[1]
    elif p[0]=='f' and g=='body': F.append([int(x.split('/')[0])-1 for x in p[1:]])
V=np.array(V)
sk=json.load(open(A+'default.mhskel')); W=json.load(open(A+'default_weights.mhw'))['weights']
J={k:V[v].mean(0) for k,v in sk['joints'].items()}
h=lambda b:J[b+'.R____head']; t=lambda b:J[b+'.R____tail']
# canonical frame: wrist at origin, fingers +X, index side +Y, back of hand +Z
o=h('wrist'); x=h('finger3-1')-o; x/=np.linalg.norm(x)
y=h('finger2-1')-h('finger5-1'); y-=x*y.dot(x); y/=np.linalg.norm(y); z=np.cross(x,y)
S=1.0/np.linalg.norm(t('finger3-3')-o)
R=np.stack([x,y,z])
C=lambda p:(R@((np.asarray(p)-o).T if np.asarray(p).ndim>1 else np.asarray(p)-o)).T*S
VC=C(V)
fingers=[f'finger{i}-{j}' for i in range(1,6) for j in range(1,4)]
meta=[f'metacarpal{i}' for i in range(1,5)]
arm=['lowerarm02','lowerarm01','upperarm02','upperarm01']
names=['wrist']+meta+fingers
keepb=names+['lowerarm02','lowerarm01']
wt=np.zeros((len(V),len(keepb)+1))
for i,b in enumerate(keepb):
    for vi,w in W.get(b+'.R',[]): wt[vi,i]=w
for b in ['upperarm02','upperarm01']:
    for vi,w in W.get(b+'.R',[]): wt[vi,-1]+=w
sel=(wt.sum(1)>.55)&(wt[:,-1]<.45)
faces=[f for f in F if all(sel[i] for i in f)]
used=sorted({i for f in faces for i in f}); mp={v:i for i,v in enumerate(used)}
P=VC[used]; w=wt[used]; w=np.hstack([w[:,:len(names)], w[:,len(names):].sum(1,keepdims=True)]); w/=w.sum(1,keepdims=True)
groups=names+['forearm']
print('verts',len(P),'faces',len(faces),'bbox',P.min(0),P.max(0))
bpy.ops.wm.read_factory_settings(use_empty=True)
me=bpy.data.meshes.new('hand'); me.from_pydata([tuple(p) for p in P],[],[[mp[i] for i in f] for f in faces]); me.update()
ob=bpy.data.objects.new('hand',me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
vg=[ob.vertex_groups.new(name=n.replace('-','_')) for n in groups]
for i in range(len(P)):
    for k in np.nonzero(w[i]>.004)[0]: vg[k].add([i],float(w[i,k]),'REPLACE')
# extend the open end of the arm
bm=bmesh.new(); bm.from_mesh(me); bm.normal_update()
b=[e for e in bm.edges if e.is_boundary]; print('boundary edges',len(b))
dl=bm.verts.layers.deform.active; fa=len(groups)-1
elbow=C(h('lowerarm01')); d=Vector(elbow).normalized()
for step in range(5):
    r=bmesh.ops.extrude_edge_only(bm,edges=b); nv=[e for e in r['geom'] if isinstance(e,bmesh.types.BMVert)]; b=[e for e in r['geom'] if isinstance(e,bmesh.types.BMEdge)]
    c=sum((v.co for v in nv),Vector())/len(nv)
    for v in nv:
        if step==0: v.co+=d*.12
        else: v.co=v.co+d*.42
        v[dl].clear(); v[dl][fa]=1
bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
bm.to_mesh(me); bm.free()
m=ob.modifiers.new('s','SUBSURF'); m.levels=2; m.render_levels=2; bpy.ops.object.modifier_apply(modifier='s')
me=ob.data
for p in me.polygons: p.use_smooth=True
# curvature as a painted-crease mask
n=len(me.vertices); co=np.empty(n*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
no=np.array([v.normal[:] for v in me.vertices]); ed=np.array([e.vertices[:] for e in me.edges])
def lap(a):
    s=np.zeros_like(a); c=np.zeros(n); np.add.at(s,ed[:,0],a[ed[:,1]]); np.add.at(s,ed[:,1],a[ed[:,0]]); np.add.at(c,ed[:,0],1); np.add.at(c,ed[:,1],1); return s/c.reshape(-1,*([1]*(a.ndim-1)))
sm=co.copy()
for _ in range(6): sm=lap(sm)*.5+sm*.5
cur=((co-sm)*no).sum(1); s=np.percentile(np.abs(cur),97); cur=np.clip(cur/s,-1,1)
for _ in range(1): cur=lap(cur)*.5+cur*.5
ca=me.color_attributes.new('Col','FLOAT_COLOR','POINT')

S01=lambda a,b,x:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1))
wr=np.zeros(n); nail=np.zeros(n)
for i in range(1,6):
    H=[C(h(f'finger{i}-{j}')) for j in (1,2,3)]+[C(t(f'finger{i}-3'))]
    d1=H[1]-H[0]; d3=H[3]-H[2]; ax=np.cross(d1,d3); ax/=np.linalg.norm(ax)
    if i>1: ax=np.array([0,1.,0]) if np.degrees(np.arcsin(min(1,np.linalg.norm(np.cross(d1/np.linalg.norm(d1),d3/np.linalg.norm(d3))))))<10 else (ax if ax[1]>0 else -ax)
    for j in (1,2):
        Y=H[j+1]-H[j]; L=np.linalg.norm(Y); Y=Y/L; X=ax-Y*ax.dot(Y); X/=np.linalg.norm(X); back=-np.cross(X,Y)
        r=co-H[j]; al=r@Y; rad=np.linalg.norm(r-np.outer(al,Y),axis=1)
        m=np.exp(-(al/(.026 if j==1 else .018))**2)*(rad<.075)*S01(.1,.6,no@back); wr=np.maximum(wr,m*(1 if j==1 else .75))
    Y=d3/np.linalg.norm(d3); L=np.linalg.norm(d3); X=ax-Y*ax.dot(Y); X/=np.linalg.norm(X); back=-np.cross(X,Y); r=co-H[2]; al=(r@Y)/L; lat=np.abs(r@X); dr=np.linalg.norm(r-np.outer(al*L,Y),axis=1)
    near=(al>.35)&(al<.8)&(dr<.07); R0=np.percentile(lat[near],98)
    nail=np.maximum(nail,S01(.46,.52,al)*(1-S01(1.10,1.16,al))*(dr<.075)*S01(.35,.6,no@back)*(1-S01(.62,.74,lat/R0)))
    print('finger',i,'tip radius',round(R0,3))
buf=np.ones((n,4)); buf[:,0]=cur*.5+.5; buf[:,1]=wr; buf[:,2]=nail; ca.data.foreach_set('color',buf.ravel())
# armature with X = curl axis
ad=bpy.data.armatures.new('rig'); ao=bpy.data.objects.new('rig',ad); bpy.context.collection.objects.link(ao)
bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
E={}
def bone(nm,H,T,par,curl):
    e=ad.edit_bones.new(nm.replace('-','_')); e.head=Vector(H); e.tail=Vector(T)
    Y=(e.tail-e.head).normalized(); X=Vector(curl); X=(X-Y*X.dot(Y)).normalized(); e.align_roll(X.cross(Y)); E[nm]=e
    if par: e.parent=E[par]
up=np.array([0,1.,0])
bone('forearm',C(h('lowerarm01')),C(h('wrist')),None,up)
bone('wrist',C(h('wrist')),C(h('finger3-1'))*.4,'forearm',up)
for i in range(1,5): bone(f'metacarpal{i}',C(h(f'metacarpal{i}')),C(t(f'metacarpal{i}')),'wrist',up)
info={}
for i in range(1,6):
    H=[C(h(f'finger{i}-{j}')) for j in (1,2,3)]+[C(t(f'finger{i}-3'))]
    d1=H[1]-H[0]; d2=H[2]-H[1]; d3=H[3]-H[2]
    cx=np.cross(d1/np.linalg.norm(d1),d3/np.linalg.norm(d3)); ang=math.degrees(math.asin(min(1,np.linalg.norm(cx))))
    cx=cx/np.linalg.norm(cx)
    if i>1:
        if cx[1]<0: cx=-cx
        ax=cx if ang>10 else up*.7+cx*.3
    else: ax=cx
    info[i]=(round(ang,1),np.round(ax,2).tolist(),np.round(H[0],2).tolist(),np.round(H[3],2).tolist())
    for j in (1,2,3): bone(f'finger{i}-{j}',H[j-1],H[j],('wrist' if i==1 else f'metacarpal{i-1}') if j==1 else f'finger{i}-{j-1}',ax)
print(json.dumps(info,indent=0))
bpy.ops.object.mode_set(mode='OBJECT')
ob.parent=ao; md=ob.modifiers.new('a','ARMATURE'); md.object=ao
print('final verts',n)
bpy.ops.object.select_all(action='SELECT')
import os; os.makedirs(os.path.dirname(OUT),exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=False,export_skins=True,export_animations=False,export_materials='NONE',export_texcoords=False,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_influence_nb=4)
print(os.path.getsize(OUT))
