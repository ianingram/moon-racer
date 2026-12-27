# (27 Dec, Ian: "more trees throughout the city: orange, maple, birch, small shrubs") the orange tree and the maple, built as trees.py builds
# the others (its functions), leaves from tools/verona clusters (ambientCG LeafSet009, CC0) tinted, oranges drawn among them
src=open(__file__.replace('trees2.py','trees.py')).read(); exec(src[:src.index('specs={')])
specs2={
 'orange': (lambda: scale8(*broadleaf(51, 1.6,.16, 5, 50, 1.7, (0,3.4,0), (2.4,1.9,2.4), 1.35, 70, droop=.04), 5.2), None),
 'maple':  (lambda: scale8(*broadleaf(61, 3.2,.3, 6, 44, 3.2, (0,7.4,0), (4.4,3.8,4.4), 2.1, 64, droop=.05), 11.8), lambda: scale8(*far(61, 3.2,.3,(0,7.4,0),(4.4,3.8,4.4),5.2), 11.8)) }
leafs={'orange':png(Image.open(T+'leaves-orange.png'),1024),'maple':png(Image.open(T+'leaves-maple.png'),1024)}
for nm,(f,ff) in specs2.items():
    b,l=f(); lods=[('tree',b,l)]+([('far',*ff())] if ff else [])
    size,tris=glb(f'/home/claude/park/out/tree-{nm}.glb', lods, barkTex, leafs[nm], 0); print(nm, size//1024,'KB', tris)
