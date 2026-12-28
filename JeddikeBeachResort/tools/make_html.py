"""Writes index.html, so that repeated scenery (paths, lamps, palms) stays easy to edit."""
import os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
models = ['rest_decor','recep_decor','kitchen','bed','dining','sofa','exercise_bike','rower','cable_station','kettlebells','punching_bag','conf_table','office_chair','golf_cart','armchair','vase','plant',*['car_' + k for k in ('compact_sedan','midsize_sedan','compact_cross','boxy_suv','three_row_suv','luxury_cross','compact_pickup','luxury_suv','electric_cross','fullsize_pickup')],'lounger','parasol','flowers','bench','treadmill','weights','suite_bed','suite_lounge','wardrobe','media','toilet','vanity','shower','quad_red','quad_blue','quad_yellow']
def E(attrs): return f'      <a-entity {attrs}></a-entity>'
def M(name, pos, ry=0, extra=''): return E(f'gltf-model="#m-{name}" position="{pos}" rotation="0 {ry} 0" {extra}')
def B(pos, size, tex, solid=False, extra=''): return E(f'position="{pos}" block="size: {size}; tex: {tex}; solid: {str(solid).lower()}" {extra}')
def sign(text, pos, ry=0, w=4, extra=''): return E(f'position="{pos}" rotation="0 {ry} 0" label="text: {text}; width: {w}{extra}"')
def Rim(pos, r, t, mat): return E(f'position="{pos}" rim="r: {r}; t: {t}; tex: {mat}"')
def shadow(x, z, w, d, y=0.135): return E(f'position="{x} {y} {z}" contact="{w} {d}"')
LED, STEEL = '#fff1d6', '#1c1d20'

st = []  # static scenery
st += [B('-30 -0.1 -3', '120 0.2 62', 'grass'), B('-42 -0.1 44', '96 0.2 32', 'grass'), B('0 0.02 45', '7 0.04 38', 'asphalt')]
st += [B(f'0 0.05 {z}', '0.2 0.02 1.5', '#f5e6a0') for z in range(29, 62, 4)]
st += [B('0 0.03 7', '4 0.06 38', 'stone'), B('0 0.035 4', '34 0.06 3', 'stone'), B('0 0.04 -14', '34 0.06 3', 'stone'),
       B('0 0.045 4', '13 0.06 13', 'stone'), B('16 0.035 10', '3 0.06 12', 'stone')]
# Entrance gate and fence
for x in (-4.6, 4.6):
    st += [B(f'{x} 2.5 48', '1.1 5 0.9', 'concrete', True), B(f'{x} 2.5 48.47', '0.5 4.6 0.04', 'walnut'),
           B(f'{x - 0.33 if x > 0 else x + 0.33} 2.5 48.48', '0.05 4.6 0.03', LED)]
st += [B('0 5.2 48', '11.2 0.4 1.3', STEEL), B('0 4.98 48.5', '8.1 0.04 0.06', LED)]
st += [B('-46.5 0.6 48', '83 1.2 0.3', 'wood', True), B('5.5 0.6 39.25', '0.3 1.2 17.5', 'wood', True), B('17.75 0.6 30.5', '24.8 1.2 0.3', 'wood', True)]
# Pier
st += [B(f'{38.5 + i * 0.8:.1f} 0.08 8', '0.7 0.1 3', 'wood') for i in range(30)]
for x in range(41, 63, 4):
    for z in (6.6, 9.4): st.append(B(f'{x} -0.3 {z}', '0.25 2 0.25', 'wood'))
st += [B('50.5 0.95 6.6', '23 0.1 0.1', 'wood'), B('50.5 0.95 9.4', '23 0.1 0.1', 'wood')]
st += [B(f'{x} 0.55 {z}', '0.12 0.9 0.12', 'wood') for x in range(39, 63, 4) for z in (6.6, 9.4)]
# Lamps along the foot bridge, one on each rail post and one between posts, with light strips under the rails
for x in range(39, 63, 2):
    for z in (6.6, 9.4):
        st.append(E(f'position="{x} 1.0 {z}" bulb=""'))
        if (x - 39) % 4: st.append(B(f'{x} 0.55 {z}', '0.08 0.9 0.08', 'wood'))
st += [B(f'50.5 0.88 {z}', '23 0.025 0.04', LED) for z in (6.68, 9.32)]
# Beach furniture
for z in (-22, -16, -8, -2, 17, 23):
    st += [M('lounger', f'35.5 0.02 {z}', -90), M('lounger', f'35.5 0.02 {z + 1.6}', -90), M('parasol', f'33.8 0 {z + 0.8}')]
# Warnings along the shore
st += [E(f'position="{x} 0 {z}" rotation="0 {ry} 0" caution=""') for x, z, ry in ((34.4, 0.6, -90), (34.4, 13.2, -90), (-6, -38.8, 0))]
# Modern bulbs along the top of the fence
bulbs = [(x, 48) for x in range(-86, -5, 4)] + [(5.5, z) for z in (31, 34.5, 38, 41.5, 45)] + [(x, 30.5) for x in (9, 13, 17, 21, 25, 29)]
st += [E(f'position="{x} 1.2 {z}" bulb=""') for x, z in bulbs]
# Fountain: round stone basin, dark rim, pedestal and upper bowl (water is added in code)
def C(pos, r, h, mat): return E(f'position="{pos}" disc="r: {r}; h: {h}; tex: {mat}"')
def Rim(pos, r, t, mat): return E(f'position="{pos}" rim="r: {r}; t: {t}; tex: {mat}"')
st += [C('0 0.2 4', 2.95, 0.4, 'stone'), Rim('0 0.48 4', 2.95, 0.17, '#1c1d20'), Rim('0 0.09 4', 3.02, 0.035, LED),
       C('0 0.75 4', 0.3, 0.8, '#1c1d20'), C('0 1.2 4', 0.86, 0.14, '#1c1d20'), Rim('0 1.3 4', 0.86, 0.045, '#d4af37')]
# Car park outside the gate, west of the drive
st.append(B('-18 0.025 39', '29 0.05 13', 'asphalt'))
st += [B(f'{-32 + i * 3.2:.1f} 0.056 {z}', '0.12 0.012 4.8', '#f4f3ef') for i in range(9) for z in (35.2, 42.8)]
st += [B('-18 0.12 32.5', '29 0.24 0.2', 'stone'), B('-18 0.12 45.5', '29 0.24 0.2', 'stone')]
for slot, z, kind in ((0, 35.2, 'compact_sedan'), (2, 35.2, 'midsize_sedan'), (3, 35.2, 'compact_cross'), (5, 35.2, 'boxy_suv'), (7, 35.2, 'three_row_suv'),
                      (0, 42.8, 'luxury_cross'), (2, 42.8, 'compact_pickup'), (4, 42.8, 'luxury_suv'), (5, 42.8, 'electric_cross'), (7, 42.8, 'fullsize_pickup')):
    st.append(M(f'car_{kind}', f'{round(-30.4 + slot * 3.2, 1)} 0.05 {z}', 90 if z < 39 else -90))
# Lighting: slim poles with halo LED heads, and low bollards along the walks
for x, z in [(-3,18),(3,18),(-8,-2),(8,-2),(-8,10),(8,10),(-12,-12),(12,-12),(-22,33.2),(-12,33.2),(-22,45),(-12,45),(-33,24),(-46,0)]:
    st += [B(f'{x} 2 {z}', '0.09 4 0.09', STEEL), Rim(f'{x} 4.05 {z}', 0.42, 0.05, STEEL), Rim(f'{x} 3.99 {z}', 0.42, 0.028, '#fff1d6'),
           B(f'{x} 4.05 {z}', '0.84 0.03 0.04', STEEL)]
bollards = [(x, z) for x in (-2.4, 2.4) for z in (13.5, 21, 31, 36, 41, 46)] + [(x, -15.8) for x in (-15, -9, 9, 15)] + [(x, -11.9) for x in (-45, -39, -33, -21, -15)]
for x, z in bollards:
    st += [B(f'{x} 0.35 {z}', '0.14 0.7 0.14', STEEL), B(f'{x} 0.63 {z}', '0.15 0.06 0.15', '#fff1d6'), B(f'{x} 0.72 {z}', '0.18 0.04 0.18', STEEL)]
# Pool: wide deck, raised coping, underwater-blue LED edge
st += [B('21 0.08 15.75', '22 0.16 15.5', 'tile'), B('21 0.25 15', '17.8 0.3 10.8', 'stone'),
       B('21 0.42 9.7', '17.6 0.03 0.08', '#8fe9ff'), B('21 0.42 20.3', '17.6 0.03 0.08', '#8fe9ff'),
       B('12.2 0.42 15', '0.08 0.03 10.6', '#8fe9ff'), B('29.8 0.42 15', '0.08 0.03 10.6', '#8fe9ff')]
for x in (13, 16.5, 20, 23.5, 27): st.append(M('lounger', f'{x} 0.16 22', 180))
st += [M('parasol', '14.8 0.16 22.4'), M('parasol', '21.8 0.16 22.4'), M('parasol', '28.6 0.16 22.4')]
# Garden with gazebo
for x in (16, 24):
    for z in (-28, -20): st.append(B(f'{x} 1.6 {z}', '0.18 3.2 0.18', STEEL, True))
st += [B(f'{15.6 + i * 0.8:.1f} 3.32 -24', '0.22 0.16 9.4', 'walnut') for i in range(12)]
st += [B(f'20 3.2 {z}', '9.6 0.18 0.18', STEEL) for z in (-28, -20)]
st += [B('20 0.06 -24', '9 0.1 9', 'wood'),
       M('bench', '20 0.11 -27'), M('bench', '17 0.11 -24', 90), M('dining', '21 0.11 -23')]
for x, z in [(13,-19),(13,-24),(13,-29),(27,-19),(27,-24),(27,-29),(17,-32),(23,-32),(-3,14),(3,14),(-6,-12),(6,-12)]:
    st.append(M('flowers', f'{x} 0 {z}', 0))

# Beach quad bikes parked behind the chalets
st.append(B('-30.5 0.03 6', '6 0.04 30', 'sand'))
for i, z in enumerate((-5, -1.5, 4, 8, 13.5, 17)):
    st += [M(('quad_red', 'quad_blue', 'quad_yellow')[i % 3], f'-29.8 0.05 {z}', 180)]

def AC(pos, ry=0): return E(f'position="{pos}" rotation="0 {ry} 0" aircon="wall"')
def Cassette(pos): return E(f'position="{pos}" aircon="ceiling"')
def Lights(w, d, h, nx, nz): return E(f'ceiling-lights="w: {w}; d: {d}; h: {h}; nx: {nx}; nz: {nz}"')
def room(pos, ry, params, kids):
    return f'      <a-entity position="{pos}" rotation="0 {ry} 0" room="{params}">\n' + '\n'.join('  ' + k for k in kids) + '\n      </a-entity>'
# Reception
st.append(room('0 0 -23', 0, 'w: 14; d: 9; h: 4; floor: marble; front: slide', [
    B('0 0.62 -2', '4.6 1.1 0.9', 'walnut', True), B('0 1.21 -2', '4.8 0.08 1.05', 'marble'), B('0 0.16 -1.52', '4.4 0.04 0.04', LED),
    B('0 2.2 -4.33', '7.6 3.9 0.08', 'walnut'), B('-3.86 2.2 -4.3', '0.06 3.7 0.05', LED), B('3.86 2.2 -4.3', '0.06 3.7 0.05', LED),
    shadow(0, -2, 5.6, 1.8), shadow(-4.6, -3, 4, 2.8), shadow(4.6, -3, 4, 2.8),
    M('recep_decor', '0 0.1 0'), M('sofa', '-4.6 0.1 -3.2'), M('sofa', '4.6 0.1 -3.2'), M('plant', '-6.2 0.1 3.6'), M('plant', '6.2 0.1 3.6'), E('position="-6.83 2.4 -3.15" rotation="0 90 0" tv="w: 2.4; h: 1.35; frame: true"'),
    E('position="6.83 2.4 -3.15" rotation="0 -90 0" tv="w: 2.4; h: 1.35; frame: true"'),
    M('vase', '-2.9 0.1 -2'), M('vase', '2.9 0.1 -2'), M('vase', '-6.1 0.1 0.2'), M('vase', '6.1 0.1 0.2'),
    M('armchair', '-4.6 0.1 0.3'), M('armchair', '4.6 0.1 0.3'),
    # carpets
    B('-4.6 0.11 -1.6', '3.6 0.02 4.6', '#bdb6a8'), B('4.6 0.11 -1.6', '3.6 0.02 4.6', '#bdb6a8'),
    B('0 0.11 1.4', '2.6 0.02 6', '#1f4e52'), B('-1.22 0.125 1.4', '0.08 0.012 6', '#d4af37'), B('1.22 0.125 1.4', '0.08 0.012 6', '#d4af37'),
    # tiered ring chandelier
    B('0 3.75 0.6', '0.02 0.5 0.02', STEEL),
    Rim('0 3.5 0.6', 1.15, 0.035, LED), Rim('0 3.3 0.6', 0.75, 0.03, '#d4af37'), Rim('0 3.14 0.6', 0.42, 0.028, LED),
    # framed art either side of the walnut wall
    *[B(f'{x} {y} {z}', s, c) for x in (-5.4, 5.4) for y, z, s, c in (
        (2.35, -4.35, '1.9 2.3 0.05', '#d4af37'), (2.35, -4.31, '1.76 2.16 0.04', '#e7e0d2'),
        (1.82, -4.28, '1.76 1.1 0.02', '#1f6f73'), (1.45, -4.27, '1.76 0.36 0.02', '#d9c08f'), (2.85, -4.28, '0.55 0.55 0.02', '#d9873f'))],
    sign('JEDDIKE', '0 2.7 -4.26', 0, 4.4, '; sub: RECEPTION'),
    AC('-5.4 3.72 -4.33'), AC('5.4 3.72 -4.33'), Cassette('-4 4 0.6'), Cassette('4 4 0.6'), Lights(14, 9, 4, 6, 3)]))
# West wing: path, conference room, basketball court, playground, golf course
st.append(B('-32 0.04 -13.6', '34 0.06 2.4', 'stone'))
chairs = [M('office_chair', f'{x} 0.1 {z}', 0 if z < 0 else 180) for x in (-1.9, -.65, .65, 1.9) for z in (-1.35, 1.35)]
st.append(room('-37 0 -22', 90, 'w: 12; d: 9; h: 3.8; floor: concrete; front: slide', chairs + [
    M('conf_table', '0 0.1 0'), M('office_chair', '-3.3 0.1 0', 90), M('office_chair', '3.3 0.1 0', -90),
    B('0 0.11 0', '8.4 0.02 4.6', '#2b3a44'), shadow(0, 0, 7, 3, 0.125),
    B('0 2.1 -4.33', '8 3.4 0.08', 'walnut'), B('0 2.1 -4.27', '4.7 2.45 0.05', STEEL),
    E('position="0 2.1 -4.23" board=""'),
    B('-4.1 2.1 -4.25', '0.05 3.2 0.04', LED), B('4.1 2.1 -4.25', '0.05 3.2 0.04', LED),
    B('0 3.3 -0.55', '5.4 0.05 0.08', LED), B('0 3.3 0.55', '5.4 0.05 0.08', LED),
    B('-2.6 3.55 0', '0.015 0.5 0.015', STEEL), B('2.6 3.55 0', '0.015 0.5 0.015', STEEL),
    M('plant', '-5.2 0.1 -3.6'), M('plant', '5.2 0.1 -3.6'), M('vase', '-5.2 0.1 3.4'),
    AC('-5 3.3 -4.33'), AC('5 3.3 -4.33'), Cassette('-3.6 3.8 0'), Cassette('3.6 3.8 0'), Lights(12, 9, 3.8, 5, 3),]))
# basketball court with side benches
st.append(E('position="-39 0 -1.5" court=""'))
st += [M('bench', '-44 0.05 -5', 90), M('bench', '-44 0.05 2', 90)]
# playground
st.append(E('position="-39 0 16.5" playground=""'))
st += [M('bench', '-33.6 0.05 20', -90), M('flowers', '-39 0 25.6', 0)]
# golf course
st.append(E('position="-66 0 2" golf=""'))
st += [M('golf_cart', '-50 0.05 24', 100), M('golf_cart', '-50 0.05 20.5', 85),
       B('-59 0.5 -21', '12 1 9', 'ghost', True)]
# Chalets (face east)
for i, z in enumerate((-4, 6, 16)):
    kids = [
        M('suite_bed', '0.5 0.1 -2.8'), M('suite_lounge', '2.9 0.1 0.9', -90), M('wardrobe', '-4 0.1 2.9', 90), M('media', '1.9 0.1 4', 180),
        shadow(0.5, -2.8, 4, 3.8, 0.125), shadow(2.9, 0.9, 2.4, 3.6, 0.125),
        # walnut feature wall with LED lines, and artwork
        B('0.3 1.8 -4.33', '4.8 3.5 0.08', 'walnut'), B('-2.13 1.8 -4.3', '0.05 3.5 0.04', LED), B('2.73 1.8 -4.3', '0.05 3.5 0.04', LED),
        B('0.5 0.14 -2.8', '2.9 0.03 2.9', LED),
        # large pale rug
        B('0.45 0.11 -0.1', '4.3 0.02 3.6', '#bdb6a8'), B('0.45 0.12 -0.1', '4.1 0.02 3.4', '#d8d2c6'),
        # linear ring chandelier
        B('-0.6 3.35 0', '0.015 0.55 0.015', STEEL), B('1 3.35 0', '0.015 0.55 0.015', STEEL),
        B('0.2 3.06 -0.45', '2.4 0.06 0.06', LED), B('0.2 3.06 0.45', '2.4 0.06 0.06', LED),
        B('-1 3.06 0', '0.06 0.06 0.96', LED), B('1.4 3.06 0', '0.06 0.06 0.96', LED),
        sign(f'SUITE {i+1}', '-1.25 1.6 4.6', 0, 0.75),
        # private en-suite behind one door: full-height walls hide everything inside
        B('-2.15 1.8 -3.11', '0.14 3.6 2.52', '#f4f3ef', True), B('-2.15 1.8 0.125', '0.14 3.6 1.75', '#f4f3ef', True),
        B('-2.15 2.975 -1.3', '0.14 1.25 1.1', '#f4f3ef'), B('-3.28 1.8 1.0', '2.2 3.6 0.14', 'walnut', True),
        B('-3.28 3.55 -1.7', '2.3 0.06 5.45', '#f8f7f4'), B('-3.28 0.12 -1.7', '2.15 0.02 5.3', 'washtile'),
        # tiled walls: outer side, back, partition and door wall
        B('-4.35 1.82 -1.7', '0.03 3.4 5.3', 'washtile'), B('-3.28 1.82 -4.34', '2.12 3.4 0.03', 'washtile'), B('-3.28 1.82 0.91', '2.12 3.4 0.03', 'washtile'),
        B('-2.235 1.82 -3.11', '0.02 3.4 2.52', 'washtile'), B('-2.235 1.82 0.125', '0.02 3.4 1.75', 'washtile'), B('-2.235 2.96 -1.3', '0.02 1.12 1.1', 'washtile'),
        # door frame
        B('-2.07 1.2 -1.88', '0.05 2.4 0.06', STEEL), B('-2.07 1.2 -0.72', '0.05 2.4 0.06', STEEL), B('-2.07 2.4 -1.3', '0.05 0.06 1.22', STEEL),
        M('vanity', '-3.3 0.1 -4.05'), M('toilet', '-4 0.1 -2.5'), M('shower', '-3.65 0.1 -0.85'),
        B('-2.95 1.15 -0.3', '0.04 2.05 0.6', 'glass'), B('-3.3 1.4 0.9', '0.9 0.04 0.06', STEEL), B('-3.3 1.15 0.88', '0.6 0.5 0.05', '#f3ede0'),
    ]
    kids += [B('3.55 2.25 -4.33', '1.3 1.7 0.05', STEEL), B('3.55 2.25 -4.29', '1.18 1.58 0.04', '#e7e0d2'),
             B('3.55 1.85 -4.26', '1.18 0.78 0.02', '#1f6f73'), B('3.75 2.55 -4.26', '0.45 0.45 0.02', '#d9a35f')]
    # closed curtains behind every pane: both front bays, above the door and the side window
    for x, cw in ((-2.6, 3.8), (2.6, 3.8)): kids.append(E(f'position="{x} 1.84 4.27" curtain="w: {cw}; h: 3.5"'))
    kids.append(E('position="0 3.13 4.27" curtain="w: 1.6; h: 0.92"'))
    kids.append(E('position="4.27 1.84 1.35" rotation="0 90 0" curtain="w: 6.3; h: 3.5"'))
    kids += [B('0 3.57 4.27', '8.9 0.06 0.18', STEEL), B('4.27 3.57 1.35', '0.18 0.06 6.3', STEEL)]
    kids.append(E('position="1.9 1.7 4.148" rotation="0 180 0" tv="w: 2.04; h: 1.15"'))
    kids += [AC('3.55 3.34 -4.33'), E('position="0 0 0" ceiling-lights="w: 6; d: 8; h: 3.6; nx: 3; nz: 3; x: 1.2"')]
    st.append(room(f'-22 0 {z}', 90, 'w: 9; d: 9; h: 3.6; floor: marble; front: swing; sides: right', kids))
# Restaurant (faces west)
st.append(room('23 0 -3', -90, 'w: 14; d: 10; h: 4; floor: wood; front: open; back: view',
    [M('dining', f'{x} 0.1 {z}') for x in (-4, 0, 4) for z in (-0.1, 2.7)] +
    [M('kitchen', '0 0.1 0'), M('rest_decor', '0 0.1 0'), B('0 0.2 -2.33', '7 0.03 0.03', LED), B('0 0.11 -3.55', '13 0.012 2.6', '#3b4a52'),
     sign('FRESH CATCH DAILY', '-6.83 2.75 -3.3', 90, 2.6), sign('OPEN KITCHEN', '6.83 2.75 -3.3', -90, 2.6),
     sign('THE CORAL KITCHEN', '0 3.45 -4.75', 0, 3.6), Lights(14, 10, 4, 5, 3)] +
    [shadow(x, z, 3.2, 1.8) for x in (-4, 0, 4) for z in (-0.1, 2.7)] +
    [B(f'{x} {y} {z}', s, c) for x in (-4, 0, 4) for z in (-0.1, 2.7) for y, s, c in ((3.6, '0.012 0.8 0.012', STEEL), (3.18, '0.5 0.09 0.5', STEEL), (3.12, '0.4 0.03 0.4', LED))]))
# Gym (faces east)
st.append(room('-23 0 -22', 90, 'w: 12; d: 10; h: 4; floor: concrete; front: open', [
    M('treadmill', '-4 0.1 -3'), M('treadmill', '-2.4 0.1 -3'), M('treadmill', '-0.8 0.1 -3'), M('weights', '3 0.1 -3.8'),
    B('-3 0.13 1.5', '1 0.04 2.2', '#2b2d31'), B('-1.4 0.13 1.5', '1 0.04 2.2', '#1f6f73'),
    B('3 2.15 -4.33', '4.5 2.62 0.05', '#1c1d20'), E('position="3 2.15 -4.29" tv="w: 4.3; h: 2.42"'),
    shadow(-2.4, -3, 4.6, 2.8), shadow(3, -3.8, 3, 1.4),
    M('exercise_bike', '-4.9 0.1 0.2'), M('exercise_bike', '-4.9 0.1 1.6'), M('exercise_bike', '-4.9 0.1 3'),
    M('rower', '0.9 0.1 1.9'), M('rower', '0.9 0.1 3.3'), M('cable_station', '5.3 0.1 0', -90),
    M('kettlebells', '5.45 0.1 3.2', -90), M('punching_bag', '2.9 0.1 0.2'),
    E('position="3.4 0.45 2.6" geometry="primitive: sphere; radius: 0.33" material="color: #1f6f73; roughness: 0.4"'),
    E('position="3.7 0.45 3.5" geometry="primitive: sphere; radius: 0.33" material="color: #e8a81c; roughness: 0.4"'),
    E('position="-5.84 2.4 -3.5" rotation="0 90 0" tv="w: 2.2; h: 1.24; frame: true"'), Lights(12, 10, 4, 4, 3)]))

dyn = [E('sea'), E('beach'), E('suite-light'),
       # horses: path start and end (x z), coat colour and behaviour
       E('horse="from: 9 29.3; to: 27 29.3; coat: #6b3a1f"'), E('horse="from: 7.5 27; to: 7.5 27; coat: #d9d4cc; graze: true; heading: -20"'),
       E('horse="from: 38.8 -34; to: 38.8 2; coat: #1d1a19"'), E('horse="from: 38.6 12; to: 38.6 27; coat: #8a4a22"'),
       E('horse="from: -28 -41; to: 14 -41; coat: #e4dfd6"'), E('horse="from: 20 -40.5; to: 20 -40.5; coat: #5a3018; graze: true; heading: 200"'),
       E('horse="from: -15.5 23; to: -5 23; coat: #a5622d"'), E('horse="from: -11 15.5; to: -11 15.5; coat: #3b2a22; graze: true; heading: 25"'),
       E('position="0 0 4" fountain class="click"'), E('position="21 0.48 15" water="w: 17; d: 10"'), E('pool-rails'), E('pool-lights'), E('depth-marks'), E('position="0 0 48" entrance-gate'),
       *[E(f'position="{x} 0.03 {z}" birds="n: 5"') for x, z in ((-9, 11), (8.5, 12), (-14, 29), (-12, -35), (-55, 8), (9, -11), (-2.6, 53))]]
for x, z in [(-9,20),(9,20),(-13,-7),(13,4),(31,2),(31,24),(9,23),(-32,11),(-32,-9),(-11,-30),(11,-30),(31,-12),(32,-27),(9,-37),(-4,-38),(5,32),(37,-38),(-46,27),(-37,-31),(-86,-30),(-85,-12),(-87,8),(-84,30),(-66,40),(-52,-34),(-70,-36),(-47,38)]:
    dyn.append(E(f'position="{x} 0 {z}" rotation="0 {(x * 47 + z * 31) % 360} 0" palm="height: {5.5 + (x + z) % 4 * 0.6}"'))
for p in ('-23 3.6 -20', '-23 3.6 -24'):
    dyn.append(E(f'position="{p}" ceiling-fan'))
for p in ('-36 3.2 -22', '-37 4.5 8', '-17 4.5 39', '0 3.3 4', '0 3.3 -21', '21 3.3 -3', '-18 3.3 6', '21 3 16'):
    dyn.append(f'      <a-light class="lamp-light" type="point" position="{p}" color="#ffc77a" intensity="0" distance="18"></a-light>')
# En-suite doors (chalet-local x -2.15, z -1.3, turned to face east)
for z in (-4, 6, 16):
    dyn.append(E(f'position="-23.3 0 {z + 2.15:.2f}" auto-door="type: swing; width: 1.1; height: 2.35; range: 1.7; turn: -1"'))
# Jetskis parked on the sea
for x, z, ry, paint in ((60, -14, 25, '#e02b20'), (68, 4, -70, '#ffc400'), (64, 27, -130, '#1565d8'), (53.5, 11.2, -90, '#e02b20'), (57.5, 11.2, -90, '#00a6a6')):
    dyn.append(E(f'position="{x} 0 {z}" rotation="0 {ry} 0" jetski="paint: {paint}"'))
# Ships and yachts anchored far out to sea
for x, z, ry, kind, n in ((118, -12, 20, 'yacht', 24), (125, 62, 165, 'yacht', 28), (112, -72, -30, 'sail', 14), (125, 22, 40, 'sail', 12), (290, 85, 5, 'cruise', 110),
                          (300, -110, 190, 'cargo', 100), (-70, -250, 80, 'cargo', 85), (45, -165, 110, 'yacht', 28), (-15, -130, 60, 'sail', 14)):
    dyn.append(E(f'position="{x} 0 {z}" rotation="0 {ry} 0" ship="kind: {kind}; len: {n}"'))
for x in (44, 56):
    dyn.append(f'      <a-light class="lamp-light" type="point" position="{x} 1.9 8" color="#ffc77a" intensity="0" distance="12"></a-light>')
# Clickable objects
dyn.append('      <a-sphere class="click" position="-38 0.36 -1" radius="0.3" color="#e2701e" bounce-on-click hover-glow></a-sphere>')
dyn += [E(f'class="click" position="{x} 0.53 {z}" rotation="0 {ry} 0" swim-ring="seed: {x}" bounce-on-click') for x, z, ry in ((18.5, 13.8, 20), (23, 16.4, -40))]
dyn.append('      <a-cylinder id="bell" class="click" position="0 1.42 -24.6" radius="0.18" height="0.22" color="#e0b24a" bounce-on-click hover-glow></a-cylinder>')
facilities = [
 ('Reception', '0 4 -15', '0 -15 0', 7, 'Check in, relax in the lounge and ring the gold bell for reservation information. The glass doors open as you approach.'),
 ('Chalets', '-15 3 6', '-18.4 6 90', 6, 'Three modern suites with glass fronts, marble floors, a platform king bed, designer lounge and a private en-suite with a rain shower. Walk up to a door and it opens.'),
 ('Restaurant', '14 3 -3', '13 -3 -90', 6, 'The Coral Kitchen: an open chef\'s kitchen, a bar with stools and six tables under designer pendant lights. Open-air dining facing the fountain.'),
 ('Pool', '16 2.6 9', '15 6 -148', 8, 'A large swimming pool with steel hand rails, loungers and parasols. Click an orange swim ring to make it hop. The water glows at night.'),
 ('Gym', '-14 3 -22', '-13 -22 90', 6, 'Fitness centre with treadmills, exercise bikes, rowers, a cable station, kettlebells, a punching bag, free weights and yoga mats.'),
 ('Beach', '37 3 3', '33 5 -100', 6, 'Sandy beach with loungers, parasols and a timber pier. Walk to the end of the pier for the view back to the resort.'),
 ('Beach Motors', '-31 3.2 6', '-37 -4 -122', 7, 'Quad bikes for rides on the sand, parked behind the chalets.'),
 ('Horses', '37 3.4 -19', '31 -19 -90', 6, 'Horses walk and graze along the shore. Click one to make it toss its head.'),
 ('Conference', '-31 3 -22', '-29 -22 90', 6, 'An ultra-modern boardroom with a video wall, a walnut table for ten and floor-to-ceiling glass.'),
 ('Basketball', '-39 3 -4', '-34.5 -8 148', 7, 'A full court with two hoops. Click the ball to bounce it.'),
 ('Playground', '-33.5 3 16', '-32.8 16.5 90', 6, 'Slide tower, swings, see-saw, merry-go-round and a sand pit for children.'),
 ('Golf', '-49 3 14', '-47 17 62', 8, 'A three-hole course with fairways, greens, bunkers, a pond and golf carts.'),
 ('Garden', '20 3 -16', '20 -14 0', 6, 'A quiet pergola among flower beds, with benches and a table. Palms sway in the breeze.')]
HIDDEN = {'Beach', 'Beach Motors', 'Horses', 'Basketball', 'Playground', 'Golf'}  # no menu tab; the places themselves are still there
for name, pos, spot, r, info in facilities:
    dyn.append(E(f'position="{pos}" facility="name: {name}; spot: {spot}; radius: {r}; info: {info}; hidden: {str(name in HIDDEN).lower()}"'))
# Entrance signboard
dyn.append(sign('JEDDIKE', '0 6.45 48.1', 0, 7.2, '; sub: BEACH RESORT; hero: true'))
dyn.append(B('0 6.45 48', '7.45 2.45 0.14', STEEL))
assets = '\n'.join(f'      <a-asset-item id="m-{n}" src="assets/models/{n}.glb"></a-asset-item>' for n in models)
html = f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Jeddike Beach Resort</title>
  <link rel="stylesheet" href="css/style.css">
  <script src="libs/aframe-v1.5.0.min.js"></script>
  <script src="js/assets.js"></script>
  <script src="js/components.js"></script>
  <script src="js/coast.js"></script>
  <script src="js/horses.js"></script>
  <script src="js/leisure.js"></script>
  <script src="js/extras.js"></script>
  <script src="js/ambience.js"></script>
</head>
<body>
  <div id="loading">Loading Jeddike Beach Resort…</div>
  <a-scene static-batch day-night loading-screen="enabled: false" shadow="type: pcfsoft"
    renderer="antialias: true; highRefreshRate: true; colorManagement: true; toneMapping: ACESFilmic; exposure: 0.78; maxCanvasWidth: 1920; maxCanvasHeight: 1920"
    cursor="rayOrigin: mouse" raycaster="objects: .click">
    <a-assets timeout="8000">
{assets}
    </a-assets>

    <a-light id="hemi" type="hemisphere" color="#dcefff" light="groundColor: #7a6a4a" intensity="1.15"></a-light>
    <a-light id="sun" type="directional" color="#fff0d0" intensity="1.5" position="25 35 30"
      light="castShadow: true; shadowCameraLeft: -85; shadowCameraRight: 75; shadowCameraTop: 70; shadowCameraBottom: -70; shadowCameraFar: 180; shadowMapWidth: 4096; shadowMapHeight: 4096; shadowBias: -0.0005"></a-light>

    <a-entity id="static">
{chr(10).join(st)}
    </a-entity>

    <a-entity id="dynamic">
{chr(10).join(dyn)}
    </a-entity>

    <a-entity id="rig" position="0 0 56" walker>
      <a-camera position="0 1.7 0" look-controls wasd-controls="enabled: false" near="0.15" far="900"></a-camera>
      <a-entity laser-controls="hand: left; model: false" raycaster="objects: .click"></a-entity>
      <a-entity laser-controls="hand: right; model: false" raycaster="objects: .click"></a-entity>
    </a-entity>
  </a-scene>

  <nav id="menu"></nav>
  <aside id="info" hidden><h2></h2><p></p></aside>
  <div id="pad">
    <span></span><button data-dir="f">▲</button><span></span>
    <button data-dir="l">◀</button><button data-dir="b">▼</button><button data-dir="r">▶</button>
  </div>
  <div id="hint">Drag to look · WASD to walk · Click the bell, basketball and fountain · N for night · Version 13</div>
  <script src="js/ui.js"></script>
</body>
</html>
'''
open('index.html', 'w', encoding='utf-8').write(html)

# Browsers block file loading for a double-clicked page, so textures and models are also packed into a script.
import base64, glob, json
kinds = {'.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary'}
packed = {p.replace(os.sep, '/'): f'data:{kinds[os.path.splitext(p)[1]]};base64,' + base64.b64encode(open(p, 'rb').read()).decode()
          for p in sorted(glob.glob('assets/*/*')) if os.path.splitext(p)[1] in kinds}
open('js/assets.js', 'w').write('/* Generated by tools/make_html.py */\n(() => {\n  const files = ' + json.dumps(packed) +
    ';\n  THREE.DefaultLoadingManager.setURLModifier(url => files[url] || url);\n})();\n')
