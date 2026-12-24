import * as THREE from 'three';

function matteMat(color, roughness = 0.88, metalness = 0.04, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness,
    metalness,
    ...extra,
  });
}

// Uniform scale: 1 scene unit === 4 ft (148 ft ICD = 37 units; 128 ft = 32 units)
export const UNITS_PER_FT = 0.25;

/**
 * Helper to create a 3D-extruded curved sidewalk arc with exact matching top elevation
 * so curved corner sidewalks weld seamlessly into the straight approach sidewalks.
 */
function buildArcExtrusion(rInner, rOuter, startAngle, endAngle, height, segments = 22) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rOuter, startAngle, endAngle, false);
  shape.absarc(0, 0, rInner, endAngle, startAngle, true);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: segments,
  });
  // ExtrudeGeometry extrudes along +Z; rotateX(-PI/2) puts XY into XZ and +Z into +Y
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * High-Craft Architectural-Model Coastal Town Roundabout Diorama:
 * - Dark architectural slate framing + 3-layer earth/sand/gravel diorama base
 * - 100% procedural curbs, gutters, 3D-extruded corner sidewalks, splitter islands, crosswalks & yield lines tied to rOuter
 * - Radial terracotta brick truck apron + beveled mountable lip + stepped stone central island + lighthouse w/ rotating beam
 * - 4 lush coastal town quadrants: detailed clapboard homes (porches, railings, dormers, warm lit windows, awnings, driveways, fences) + 36 sculpted 3-tone trees & coastal shrubs
 * - Detailed WB-67 / WB-40 / SU-30 tractor-trailer (chrome stacks, mirrors, fuel tanks, amber roof lights, reefer, tandem bogies)
 * - 4 varied approach vehicles (sedans, SUV, pickup) obeying dynamic rOuter yield-line stopping & circulating-gap physics!
 */
export function buildRoundaboutDiorama(scene, options = {}) {
  const isMobile = Boolean(options.isMobile);

  // Dark crisp architectural slate void framing the sunlit coastal diorama slab
  scene.background = new THREE.Color('#27343D');
  scene.fog = new THREE.Fog('#27343D', 120, 270);

  const hemiLight = new THREE.HemisphereLight('#F2F8FD', '#7A6E5A', 0.94);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#FFEED4', 2.35);
  sunLight.position.set(38, 56, 30);
  sunLight.castShadow = true;
  const shadowSize = isMobile ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 175;
  const sd = 44;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#A5C8E4', 0.46);
  rimLight.position.set(-36, 26, -30);
  scene.add(rimLight);

  // =========================================================================
  // 1. LAYERED DIORAMA BASE, COASTAL LAWN & ASPHALT APPROACHES
  // =========================================================================
  const SLAB = 70;
  const Y_ROAD = 0.24;
  const Y_WALK_TOP = 0.46;

  // Cleanly stacked geological strata around the diorama perimeter
  const earthBase = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB, 3.0, SLAB),
    matteMat('#4A3D34', 0.96, 0.02)
  );
  earthBase.position.y = -2.85;
  scene.add(earthBase);

  const sandLayer = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB, 1.05, SLAB),
    matteMat('#9B6D49', 0.94, 0.02)
  );
  sandLayer.position.y = -0.825;
  scene.add(sandLayer);

  const subbaseLayer = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB, 0.36, SLAB),
    matteMat('#8C9093', 0.93, 0.03)
  );
  subbaseLayer.position.y = -0.12;
  scene.add(subbaseLayer);

  // Lush coastal town lawn
  const lawn = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB, 0.16, SLAB),
    matteMat('#7C9C5B', 0.92, 0.02)
  );
  lawn.position.y = 0.14;
  lawn.receiveShadow = true;
  scene.add(lawn);

  // Asphalt approaches (N-S & E-W)
  const asphaltMat = matteMat('#444A51', 0.89, 0.04);
  const legNS = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.12, SLAB), asphaltMat);
  legNS.position.y = Y_ROAD - 0.06;
  legNS.receiveShadow = true;
  scene.add(legNS);

  const legEW = new THREE.Mesh(new THREE.BoxGeometry(SLAB, 0.12, 10.0), asphaltMat);
  legEW.position.y = Y_ROAD - 0.06;
  legEW.receiveShadow = true;
  scene.add(legEW);

  // Shared materials
  const concMat = matteMat('#D3D5CF', 0.88, 0.03);
  const curbMat = matteMat('#BABDB8', 0.86, 0.04);
  const gutterMat = matteMat('#9FA5AA', 0.9, 0.03);
  const adaYellowMat = matteMat('#EAB92C', 0.72, 0.06);
  const stripeWhite = new THREE.MeshBasicMaterial({ color: '#EFF3F6' });
  const stripeYellow = new THREE.MeshBasicMaterial({ color: '#E8B838' });
  const darkMetal = matteMat('#31383F', 0.62, 0.42);
  const glassMat = matteMat('#4A6E8A', 0.24, 0.34);
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: '#DFC186',
    emissive: '#B8893D',
    emissiveIntensity: 0.24,
    roughness: 0.28,
    metalness: 0.18,
    flatShading: true,
  });

  // =========================================================================
  // 2. PARAMETRIC 4-QUADRANT APPROACHES, 3D CORNER SIDEWALKS & CURBS
  // =========================================================================
  const approachGroups = [];
  const quarterArcs = [];
  const quarterCurbs = [];
  const walkSegs = [];

  for (let i = 0; i < 4; i++) {
    const qg = new THREE.Group();
    qg.rotation.y = (i * Math.PI) / 2;

    // 3D-extruded curved corner sidewalk (exact top height = Y_WALK_TOP, welds seamlessly!)
    const arcMesh = new THREE.Mesh(
      buildArcExtrusion(16.25, 18.85, 0.28, Math.PI / 2 - 0.28, 0.24),
      concMat
    );
    arcMesh.position.y = Y_WALK_TOP - 0.24;
    arcMesh.receiveShadow = true;
    arcMesh.castShadow = true;
    qg.add(arcMesh);
    quarterArcs.push(arcMesh);

    const qCurb = new THREE.Mesh(
      new THREE.TorusGeometry(16, 0.24, 6, 22, Math.PI / 2 - 0.52).rotateX(Math.PI / 2),
      curbMat
    );
    qCurb.position.y = Y_WALK_TOP - 0.04;
    qCurb.rotation.y = 0.26;
    qCurb.castShadow = true;
    qg.add(qCurb);
    quarterCurbs.push(qCurb);

    // Dynamic inner sub-group that shifts straight out/in with rOuter
    const approachSlide = new THREE.Group();

    // Raised concrete splitter island with tapered nose, crosswalk refuge cut, & Keep-Right sign
    const splitterFront = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.26, 2.2), curbMat);
    splitterFront.position.set(0, Y_ROAD + 0.13, 1.4);
    splitterFront.castShadow = true;
    splitterFront.receiveShadow = true;
    approachSlide.add(splitterFront);

    const splitterBack = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.26, 2.8), curbMat);
    splitterBack.position.set(0, Y_ROAD + 0.13, 5.7);
    splitterBack.castShadow = true;
    splitterBack.receiveShadow = true;
    approachSlide.add(splitterBack);

    const spYellow = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.04, 0.72), stripeYellow);
    spYellow.position.set(0, Y_ROAD + 0.27, 0.68);
    approachSlide.add(spYellow);

    // Keep-Right sign on splitter island
    const krPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.85, 6), darkMetal);
    krPost.position.set(0, Y_ROAD + 1.15, 1.65);
    approachSlide.add(krPost);
    const krSign = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.0, 0.08), stripeWhite);
    krSign.position.set(0, Y_ROAD + 2.0, 1.65);
    krSign.castShadow = true;
    approachSlide.add(krSign);
    const krArrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.46, 3).rotateZ(Math.PI * 0.78), matteMat('#1C2126'));
    krArrow.position.set(0, Y_ROAD + 2.0, 1.71);
    krArrow.scale.set(1, 1, 0.2);
    approachSlide.add(krArrow);

    // Continental ladder crosswalk + yellow ADA tactile dome pads on BOTH sides + splitter refuge
    for (let x = -3.8; x <= 3.8; x += 1.25) {
      if (Math.abs(x) < 0.75) continue;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.025, 1.85), stripeWhite);
      bar.position.set(x, Y_ROAD + 0.015, 3.4);
      approachSlide.add(bar);
    }
    [-5.45, 5.45].forEach((ax) => {
      const ada = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.04, 1.65), adaYellowMat);
      ada.position.set(ax, Y_WALK_TOP + 0.015, 3.4);
      approachSlide.add(ada);
    });
    // Refuge tactile pad inside splitter island cut
    const refugeAda = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 1.55), adaYellowMat);
    refugeAda.position.set(0, Y_ROAD + 0.02, 3.4);
    approachSlide.add(refugeAda);

    // Yield "Shark-Teeth" line on entry right lane (x > 0)
    for (let tx = 1.2; tx <= 4.1; tx += 0.95) {
      const tooth = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.65, 3).rotateX(-Math.PI / 2),
        stripeWhite
      );
      tooth.scale.set(1, 0.05, 1);
      tooth.position.set(tx, Y_ROAD + 0.015, 0.4);
      approachSlide.add(tooth);
    }

    // Approach YIELD sign (red/white inverted triangle on post)
    const yPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), darkMetal);
    yPost.position.set(5.95, Y_WALK_TOP + 1.2, 0.95);
    yPost.castShadow = true;
    approachSlide.add(yPost);
    const yTri = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.95, 3).rotateX(Math.PI), matteMat('#D94336'));
    yTri.position.set(5.95, Y_WALK_TOP + 2.4, 0.95);
    yTri.scale.set(1, 1, 0.12);
    yTri.castShadow = true;
    approachSlide.add(yTri);
    const yInner = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.58, 3).rotateX(Math.PI), stripeWhite);
    yInner.position.set(5.95, Y_WALK_TOP + 2.44, 1.01);
    yInner.scale.set(1, 1, 0.14);
    approachSlide.add(yInner);

    // Pedestrian Crossing yellow diamond warning sign beside crosswalk
    const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.4, 6), darkMetal);
    pPost.position.set(-5.95, Y_WALK_TOP + 1.15, 4.1);
    approachSlide.add(pPost);
    const pDia = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.08), matteMat('#F2B829'));
    pDia.position.set(-5.95, Y_WALK_TOP + 2.3, 4.1);
    pDia.rotation.z = Math.PI / 4;
    pDia.castShadow = true;
    approachSlide.add(pDia);

    qg.add(approachSlide);
    approachGroups.push(approachSlide);

    // Straight approach sidewalks, curbs, gutters & double yellow centerlines (procedurally stretched to exact arc tangent!)
    const walkLen = 14.5;
    const walkCenter = 27.6;
    const walkA = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, walkLen), concMat);
    walkA.position.set(6.55, Y_WALK_TOP - 0.12, walkCenter);
    walkA.receiveShadow = true;
    walkA.castShadow = true;
    qg.add(walkA);
    const walkB = new THREE.Mesh(new THREE.BoxGeometry(walkLen, 0.24, 2.6), concMat);
    walkB.position.set(walkCenter, Y_WALK_TOP - 0.12, 6.55);
    walkB.receiveShadow = true;
    walkB.castShadow = true;
    qg.add(walkB);

    const curbA = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.30, walkLen), curbMat);
    curbA.position.set(5.15, Y_WALK_TOP - 0.11, walkCenter);
    curbA.castShadow = true;
    qg.add(curbA);
    const gutterA = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, walkLen), gutterMat);
    gutterA.position.set(4.76, Y_ROAD + 0.01, walkCenter);
    qg.add(gutterA);

    const curbB = new THREE.Mesh(new THREE.BoxGeometry(walkLen, 0.30, 0.32), curbMat);
    curbB.position.set(walkCenter, Y_WALK_TOP - 0.11, 5.15);
    curbB.castShadow = true;
    qg.add(curbB);
    const gutterB = new THREE.Mesh(new THREE.BoxGeometry(walkLen, 0.04, 0.55), gutterMat);
    gutterB.position.set(walkCenter, Y_ROAD + 0.01, 4.76);
    qg.add(gutterB);

    // Approach double-yellow centerline behind the splitter island
    const centerLine = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 8.0), stripeYellow);
    centerLine.position.set(0, Y_ROAD + 0.014, 30.8);
    qg.add(centerLine);

    // Vintage coastal pedestrian lamp post, slatted bench & Speed Limit sign near outer edge
    const lamp = new THREE.Group();
    lamp.position.set(6.6, Y_WALK_TOP, 30.2);
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.7, 8), darkMetal);
    lBase.position.y = 0.35;
    lamp.add(lBase);
    const lShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.1, 8), darkMetal);
    lShaft.position.y = 2.6;
    lShaft.castShadow = true;
    lamp.add(lShaft);
    const lGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFF6D8' }));
    lGlobe.position.y = 4.78;
    lamp.add(lGlobe);
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.20, 8), darkMetal);
    lCap.position.y = 5.12;
    lamp.add(lCap);
    qg.add(lamp);

    const bench = new THREE.Group();
    bench.position.set(6.8, Y_WALK_TOP, 27.2);
    const bSeat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 2.0), matteMat('#8E623E', 0.88, 0.04));
    bSeat.position.y = 0.42;
    bSeat.castShadow = true;
    bench.add(bSeat);
    const bBack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 2.0), matteMat('#8E623E', 0.88, 0.04));
    bBack.position.set(0.30, 0.68, 0);
    bBack.castShadow = true;
    bench.add(bBack);
    qg.add(bench);

    const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.4, 6), darkMetal);
    sPost.position.set(5.95, Y_WALK_TOP + 1.15, 32.6);
    qg.add(sPost);
    const sBoard = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.02, 0.08), stripeWhite);
    sBoard.position.set(5.95, Y_WALK_TOP + 2.3, 32.6);
    sBoard.castShadow = true;
    qg.add(sBoard);

    walkSegs.push({ walkA, walkB, curbA, curbB, gutterA, gutterB, centerLine });
    scene.add(qg);
  }

  // =========================================================================
  // 3. DYNAMIC CIRCULATING RING, TERRACOTTA APRON, CENTRAL ISLAND & LIGHTHOUSE
  // =========================================================================
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(10, 16, 60).rotateX(-Math.PI / 2), asphaltMat);
  ringMesh.position.y = Y_ROAD + 0.006;
  ringMesh.receiveShadow = true;
  scene.add(ringMesh);

  const outerStripe = new THREE.Mesh(new THREE.RingGeometry(15.6, 15.85, 60).rotateX(-Math.PI / 2), stripeWhite);
  outerStripe.position.y = Y_ROAD + 0.015;
  scene.add(outerStripe);

  // Terracotta brick mountable truck apron + beveled concrete lip
  const apronMat = matteMat('#B86647', 0.88, 0.04);
  const apronMesh = new THREE.Mesh(new THREE.RingGeometry(7, 10, 60).rotateX(-Math.PI / 2), apronMat);
  apronMesh.position.y = Y_ROAD + 0.045;
  apronMesh.receiveShadow = true;
  scene.add(apronMesh);

  const apronLip = new THREE.Mesh(new THREE.TorusGeometry(10, 0.14, 6, 60).rotateX(Math.PI / 2), curbMat);
  apronLip.position.y = Y_ROAD + 0.04;
  scene.add(apronLip);

  // Radial brick paver lines across the truck apron (subtle architectural craft)
  const paverLineGroup = new THREE.Group();
  const paverLineMat = new THREE.MeshBasicMaterial({ color: '#8F4C33' });
  const paverLines = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const pl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.015, 0.055), paverLineMat);
    pl.rotation.y = -a;
    pl.position.y = Y_ROAD + 0.056;
    paverLineGroup.add(pl);
    paverLines.push({ mesh: pl, ang: a });
  }
  scene.add(paverLineGroup);

  // Raised Central Island with stepped stone retaining wall, brick plaza, detailed lighthouse & landscaping
  const islandGroup = new THREE.Group();
  const islandBase = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.28, 0.72, 40), matteMat('#A8ADB2', 0.88, 0.04));
  islandBase.position.y = Y_ROAD + 0.36;
  islandBase.castShadow = true;
  islandBase.receiveShadow = true;
  islandGroup.add(islandBase);

  const islandGrass = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.8, 0.32, 40), matteMat('#769A56', 0.92, 0.02));
  islandGrass.position.y = Y_ROAD + 0.76;
  islandGrass.receiveShadow = true;
  islandGroup.add(islandGrass);

  // Coastal Lighthouse Monument with stone plinth, red-and-white stripes, gallery deck & rotating warm beam
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.98, 0.68, 10), matteMat('#91989E', 0.88, 0.05));
  plinth.position.y = Y_ROAD + 1.15;
  plinth.castShadow = true;
  islandGroup.add(plinth);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 1.15, 3.6, 10), matteMat('#F3F1EC', 0.86, 0.03));
  tower.position.y = Y_ROAD + 3.2;
  tower.castShadow = true;
  islandGroup.add(tower);

  const stripe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.92, 0.62, 10), matteMat('#C9493B', 0.8, 0.05));
  stripe1.position.y = Y_ROAD + 3.55;
  islandGroup.add(stripe1);

  const stripe2 = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.11, 0.56, 10), matteMat('#C9493B', 0.8, 0.05));
  stripe2.position.y = Y_ROAD + 2.15;
  islandGroup.add(stripe2);

  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.84, 0.18, 10), darkMetal);
  gallery.position.y = Y_ROAD + 4.95;
  gallery.castShadow = true;
  islandGroup.add(gallery);

  const beaconGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.48, 0.56, 10),
    new THREE.MeshBasicMaterial({ color: '#FFF5C4' })
  );
  beaconGlass.position.y = Y_ROAD + 5.32;
  islandGroup.add(beaconGlass);

  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.92, 10), matteMat('#2E3A44', 0.62, 0.35));
  lanternCap.position.y = Y_ROAD + 6.02;
  lanternCap.castShadow = true;
  islandGroup.add(lanternCap);

  const beaconPivot = new THREE.Group();
  beaconPivot.position.y = Y_ROAD + 5.32;
  const beamCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.6, 6.2, 12, 1, true).rotateZ(Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: '#FFF0AA',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  beamCone.position.x = 3.1;
  beaconPivot.add(beamCone);
  islandGroup.add(beaconPivot);

  // Sculpted island pines, hydrangeas & coastal boulders
  const foliageMats = [
    matteMat('#385E36', 0.9, 0.02),
    matteMat('#4A7341', 0.9, 0.02),
    matteMat('#2D4B2B', 0.9, 0.02),
  ];
  const shrubMatA = matteMat('#678C50', 0.9, 0.02);
  const flowerMatA = matteMat('#E695A8', 0.88, 0.02);
  const flowerMatB = matteMat('#7FA8D4', 0.88, 0.02);
  const trunkMat = matteMat('#594433', 0.94, 0.02);
  const rockMat = matteMat('#80858A', 0.92, 0.04);

  function addTree(parent, x, y, z, scale = 1.0, idx = 0) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 1.9 * scale, 6), trunkMat);
    tr.position.set(x, y + 0.95 * scale, z);
    tr.castShadow = true;
    parent.add(tr);
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.32 * scale, 0), foliageMats[idx % 3]);
    c1.position.set(x, y + 2.45 * scale, z);
    c1.castShadow = true;
    parent.add(c1);
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.88 * scale, 0), foliageMats[(idx + 1) % 3]);
    c2.position.set(x + 0.36 * scale, y + 3.25 * scale, z - 0.25 * scale);
    c2.castShadow = true;
    parent.add(c2);
  }

  [[-2.4, -1.8, 0.85], [2.5, -1.4, 0.78], [0.8, 2.5, 0.82], [-2.1, 1.9, 0.68]].forEach(([px, pz, s], idx) => {
    addTree(islandGroup, px, Y_ROAD + 0.88, pz, s, idx);
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const mat = i % 3 === 0 ? flowerMatA : i % 3 === 1 ? flowerMatB : shrubMatA;
    const sh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56, 0), mat);
    sh.position.set(Math.cos(a) * 3.15, Y_ROAD + 1.08, Math.sin(a) * 3.15);
    sh.scale.set(1.15, 0.68, 1.15);
    sh.castShadow = true;
    islandGroup.add(sh);
  }

  // 4 Yellow/Black Roundabout Chevron Signs around the island perimeter
  const chevrons = [];
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const cg = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.4, 6), darkMetal);
    post.position.y = Y_ROAD + 1.4;
    cg.add(post);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.70, 0.08), matteMat('#F0B829'));
    panel.position.y = Y_ROAD + 2.08;
    panel.castShadow = true;
    cg.add(panel);
    const arrow = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.46, 0.1), matteMat('#1F2327'));
    arrow.position.y = Y_ROAD + 2.08;
    arrow.rotation.z = 0.75;
    cg.add(arrow);
    cg.rotation.y = ang;
    islandGroup.add(cg);
    chevrons.push({ group: cg, ang });
  }
  scene.add(islandGroup);

  // Swept-Path Envelope Ribbon (renders cleanly over island grass ONLY on Curb Strike!)
  const sweepMat = new THREE.MeshBasicMaterial({
    color: '#2FB7C4',
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthTest: true,
  });
  const sweepRibbon = new THREE.Mesh(new THREE.RingGeometry(8, 14, 60).rotateX(-Math.PI / 2), sweepMat);
  sweepRibbon.position.y = Y_ROAD + 0.075;
  sweepRibbon.renderOrder = 5;
  scene.add(sweepRibbon);

  // =========================================================================
  // 4. LUSH COASTAL TOWN ARCHITECTURE & DENSE TREE GROVES (SAFE OF MAX ICD!)
  // =========================================================================
  const fenceMat = matteMat('#F2F4F5', 0.9, 0.02);
  const trimWhite = matteMat('#F4F2EC', 0.88, 0.02);

  function addCoastalHouse(x, z, rotY, wallHex, roofHex, accentHex, seed) {
    const g = new THREE.Group();
    g.position.set(x, 0.22, z);
    g.rotation.y = rotY;

    // Stone foundation plinth
    const plinthH = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.55, 6.6), matteMat('#9A9FA3', 0.9, 0.03));
    plinthH.position.y = 0.275;
    g.add(plinthH);

    // White picket perimeter fence with posts
    [-3.3, 3.3].forEach((fx) => {
      const fPanel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.72, 0.12), fenceMat);
      fPanel.position.set(fx, 0.36, 5.25);
      fPanel.castShadow = true;
      g.add(fPanel);
    });
    [-5.35, -1.25, 1.25, 5.35].forEach((px) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.92, 0.22), fenceMat);
      post.position.set(px, 0.46, 5.25);
      g.add(post);
    });

    // Front stone walkway & flanking driveway pad
    const walkway = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 6.2), concMat);
    walkway.position.set(0, 0.06, 6.5);
    walkway.receiveShadow = true;
    g.add(walkway);

    // Lush foundation flowerbeds & coastal hydrangeas
    [-3.4, -2.0, 2.0, 3.4].forEach((sx, sIdx) => {
      const bush = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.56 + (sIdx % 2) * 0.14, 0),
        sIdx % 2 === 0 ? (seed % 2 === 0 ? flowerMatA : flowerMatB) : shrubMatA
      );
      bush.position.set(sx, 0.42, 4.88);
      bush.scale.set(1.18, 0.70, 0.95);
      bush.castShadow = true;
      g.add(bush);
    });

    // Curbside mailbox
    const mbPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.14), matteMat('#6D5845'));
    mbPost.position.set(1.45, 0.54, 8.2);
    g.add(mbPost);
    const mbBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.55), matteMat('#43515E'));
    mbBox.position.set(1.45, 1.10, 8.2);
    g.add(mbBox);

    // Main two-story clapboard house body + corner trim boards
    const body = new THREE.Mesh(new THREE.BoxGeometry(8.8, 5.4, 6.4), matteMat(wallHex, 0.9, 0.02));
    body.position.y = 3.1;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Covered front porch deck + white railing + columns + striped awning roof
    const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.42, 2.15), matteMat('#9D9589', 0.9, 0.03));
    porchDeck.position.set(0, 0.21, 4.1);
    porchDeck.receiveShadow = true;
    g.add(porchDeck);

    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.26, 2.45), matteMat(accentHex, 0.78, 0.06));
    porchRoof.position.set(0, 2.95, 4.05);
    porchRoof.rotation.x = 0.24;
    porchRoof.castShadow = true;
    g.add(porchRoof);

    // White porch railings between outer columns
    [-2.5, 2.5].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 0.10), fenceMat);
      rail.position.set(rx, 0.78, 4.92);
      g.add(rail);
    });
    [-3.7, -1.35, 1.35, 3.7].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.5, 0.24), fenceMat);
      col.position.set(px, 1.62, 4.92);
      col.castShadow = true;
      g.add(col);
    });

    // Steep pitched roof + gabled dormer + brick chimney w/ cap
    const roof = new THREE.Mesh(new THREE.ConeGeometry(7.0, 3.6, 4).rotateY(Math.PI / 4), matteMat(roofHex, 0.86, 0.06));
    roof.scale.set(1.06, 1, 0.82);
    roof.position.y = 7.55;
    roof.castShadow = true;
    g.add(roof);

    const dormer = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.65, 1.9), matteMat(wallHex, 0.9, 0.02));
    dormer.position.set(0, 6.9, 2.0);
    dormer.castShadow = true;
    g.add(dormer);
    const dWin = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.0, 0.14), warmGlassMat);
    dWin.position.set(0, 6.9, 2.96);
    g.add(dWin);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.5, 0.98), matteMat('#A35643', 0.92, 0.04));
    chimney.position.set(seed % 2 === 0 ? -2.8 : 2.8, 7.7, -1.4);
    chimney.castShadow = true;
    g.add(chimney);
    const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 1.18), trimWhite);
    chimCap.position.set(seed % 2 === 0 ? -2.8 : 2.8, 9.0, -1.4);
    g.add(chimCap);

    // Front door + warm lit shuttered windows on both floors
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.28, 2.2, 0.16), matteMat(accentHex, 0.78, 0.08));
    door.position.set(0, 1.55, 3.22);
    g.add(door);

    [-2.6, 2.6].forEach((wx) => {
      [1.72, 4.4].forEach((wy, fIdx) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.44, 0.12), trimWhite);
        frame.position.set(wx, wy, 3.22);
        g.add(frame);
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.22, 0.14), fIdx === 0 ? warmGlassMat : glassMat);
        win.position.set(wx, wy, 3.24);
        g.add(win);
        [-0.78, 0.78].forEach((sx) => {
          const sh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.32, 0.14), matteMat(accentHex, 0.82, 0.06));
          sh.position.set(wx + sx, wy, 3.25);
          g.add(sh);
        });
      });
    });

    scene.add(g);
  }

  addCoastalHouse(-25.8, -25.2,  Math.PI * 0.25, '#F3F0E9', '#4A5969', '#3D7694', 1);
  addCoastalHouse( 25.8, -25.2, -Math.PI * 0.25, '#E2ECEA', '#525C62', '#C25642', 2);
  addCoastalHouse( 25.8,  25.2, -Math.PI * 0.75, '#EFE5D1', '#65584E', '#3A7865', 3);
  addCoastalHouse(-25.8,  25.2,  Math.PI * 0.75, '#E8EEF2', '#475664', '#4B6B8C', 4);

  // Dense coastal pine/oak groves & rocks in all 4 outer quadrants (kept strictly at r >= 23.2 so ZERO clipping even at 155 ft ICD!)
  const quadrantTreeOffsets = [
    [13.5, 29.8, 1.05], [17.8, 31.4, 0.92], [30.2, 14.2, 1.08], [31.6, 18.8, 0.88],
    [11.4, 24.4, 0.86], [24.2, 11.4, 0.90], [32.2, 31.8, 1.12], [19.2, 19.6, 0.82],
    [14.8, 32.5, 0.76],
  ];
  const signs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  let tIdx = 0;
  signs.forEach(([sx, sz]) => {
    quadrantTreeOffsets.forEach(([ox, oz, sc]) => {
      const tx = sx * ox;
      const tz = sz * oz;
      // Avoid placing right on top of the house footprint (around ±25.8, ±25.2)
      if (Math.hypot(tx - sx * 25.8, tz - sz * 25.2) < 7.2) return;
      addTree(scene, tx, 0.22, tz, sc, tIdx++);
    });

    // Scattered coastal rocks & shrubs near quadrant edges
    for (let r = 0; r < 4; r++) {
      const rx = sx * (12.2 + r * 5.2);
      const rz = sz * (32.4 - (r % 2) * 2.2);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (r % 2) * 0.18, 0), rockMat);
      rock.position.set(rx, 0.36, rz);
      rock.scale.set(1.2, 0.65, 1.0);
      scene.add(rock);
    }
  });

  // =========================================================================
  // 5. HIGH-DETAIL ARTICULATED WB-67 / WB-40 / SU-30 TRACTOR-TRAILER
  // =========================================================================
  const tractorGroup = new THREE.Group();
  const trailerGroup = new THREE.Group();
  const cabYellow = matteMat('#E0A228', 0.65, 0.18);
  const trailerWhite = matteMat('#F1F4F7', 0.70, 0.12);
  const chromeMat = matteMat('#C2CAD1', 0.32, 0.65);
  const tireMat = matteMat('#1E2226', 0.92, 0.05);
  const rimMat = matteMat('#A8B2BA', 0.40, 0.50);
  const shadMat = new THREE.MeshBasicMaterial({ color: '#161A1E', transparent: true, opacity: 0.40, depthWrite: false });
  const hlMat = new THREE.MeshBasicMaterial({ color: '#FFF6C8' });
  const amberMat = new THREE.MeshBasicMaterial({ color: '#FFB830' });

  const cabShadow = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.6).rotateX(-Math.PI / 2), shadMat);
  cabShadow.position.set(0.15, 0.05, 0.12);
  tractorGroup.add(cabShadow);

  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.35, 2.05), cabYellow);
  cabBody.position.set(-0.3, 1.62, 0);
  tractorGroup.add(cabBody);

  // Sleeper roof aero fairing & amber clearance lights
  const fairing = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.2, 4).rotateZ(Math.PI / 2).rotateX(Math.PI / 4), cabYellow);
  fairing.scale.set(0.75, 1, 1.15);
  fairing.position.set(-0.35, 3.05, 0);
  tractorGroup.add(fairing);
  [-0.55, 0, 0.55].forEach((az) => {
    const cl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.14), amberMat);
    cl.position.set(1.26, 2.82, az);
    tractorGroup.add(cl);
  });

  // Sloped hood + chrome grille + bumper + headlights + fuel tanks + side mirrors
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.35, 1.72), cabYellow);
  hood.position.set(2.1, 1.18, 0);
  tractorGroup.add(hood);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 1.18), chromeMat);
  grille.position.set(3.08, 1.16, 0);
  tractorGroup.add(grille);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 2.15), chromeMat);
  bumper.position.set(3.06, 0.56, 0);
  tractorGroup.add(bumper);

  [-1.08, 1.08].forEach((oz) => {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.45, 6), chromeMat);
    stack.position.set(-1.62, 2.15, oz);
    tractorGroup.add(stack);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.35, 8).rotateZ(Math.PI / 2), chromeMat);
    tank.position.set(0.5, 0.62, oz * 0.88);
    tractorGroup.add(tank);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.22), darkMetal);
    mirror.position.set(1.15, 2.05, oz * 1.1);
    tractorGroup.add(mirror);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.28), hlMat);
    hl.position.set(3.08, 0.96, oz * 0.72);
    tractorGroup.add(hl);
  });

  const cabWin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.88, 1.78), matteMat('#354B60', 0.3, 0.25));
  cabWin.position.set(1.32, 2.1, 0);
  tractorGroup.add(cabWin);

  const wGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10).rotateX(Math.PI / 2);
  const rGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.33, 8).rotateX(Math.PI / 2);
  [2.1, -0.65, -1.7].forEach((ax) => {
    [-1.04, 1.04].forEach((az) => {
      const wg = new THREE.Group();
      wg.position.set(ax, 0.45, az);
      wg.add(new THREE.Mesh(wGeo, tireMat), new THREE.Mesh(rGeo, rimMat));
      tractorGroup.add(wg);
    });
  });
  scene.add(tractorGroup);

  // Detailed Semi-Trailer
  const trShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.55).rotateX(-Math.PI / 2), shadMat);
  trShadow.position.set(0, 0.05, 0.12);
  trailerGroup.add(trShadow);
  const trBox = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.88, 2.16), trailerWhite);
  trBox.position.set(0, 1.98, 0);
  trailerGroup.add(trBox);
  const trStripe = new THREE.Mesh(new THREE.BoxGeometry(1.01, 0.28, 2.2), matteMat('#2B8AA8', 0.68, 0.14));
  trStripe.position.set(0, 1.56, 0);
  trailerGroup.add(trStripe);
  const reefer = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.25, 1.4), matteMat('#88929B', 0.65, 0.25));
  reefer.position.set(0.95, 2.2, 0);
  trailerGroup.add(reefer);
  const trWheelL = new THREE.Group();
  trWheelL.add(new THREE.Mesh(wGeo, tireMat), new THREE.Mesh(rGeo, rimMat));
  const trWheelR = trWheelL.clone();
  const trWheelL2 = trWheelL.clone();
  const trWheelR2 = trWheelL.clone();
  trailerGroup.add(trWheelL, trWheelR, trWheelL2, trWheelR2);
  scene.add(trailerGroup);

  // =========================================================================
  // 6. 4 VARIED WAITING APPROACH VEHICLES (DYNAMIC rOuter YIELD-LINE STOPPING!)
  // =========================================================================
  const carWheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10).rotateX(Math.PI / 2);

  function buildWaitCar({ color, style, rotY, laneAxis, laneSign, laneOffset }) {
    const g = new THREE.Group();
    const shad = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.95).rotateX(-Math.PI / 2), shadMat);
    shad.position.set(0.1, 0.04, 0.1);
    g.add(shad);

    const bodyLen = style === 'pickup' ? 3.5 : 3.2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(bodyLen, 0.68, 1.62), matteMat(color, 0.56, 0.22));
    body.position.y = 0.58;
    g.add(body);

    const cabLen = style === 'suv' ? 2.15 : style === 'pickup' ? 1.25 : 1.62;
    const cabX = style === 'pickup' ? 0.35 : -0.15;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(cabLen, 0.58, 1.42), matteMat('#2C3B4C', 0.32, 0.28));
    cab.position.set(cabX, 1.14, 0);
    g.add(cab);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(cabLen - 0.16, 0.08, 1.36), matteMat(color, 0.58, 0.2));
    roof.position.set(cabX, 1.44, 0);
    g.add(roof);

    [-1.02, 1.02].forEach((wx) => {
      [-0.78, 0.78].forEach((wz) => {
        const w = new THREE.Mesh(carWheelGeo, tireMat);
        w.position.set(wx, 0.32, wz);
        g.add(w);
      });
    });

    const brakeMat = new THREE.MeshBasicMaterial({ color: '#7A241E' });
    [-0.52, 0.52].forEach((oz) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.26), hlMat);
      hl.position.set(bodyLen * 0.5 + 0.02, 0.60, oz);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.28), brakeMat);
      tl.position.set(-bodyLen * 0.5 - 0.02, 0.60, oz);
      g.add(tl);
    });

    g.rotation.y = rotY;
    scene.add(g);
    return { group: g, brakeMat, laneAxis, laneSign, laneOffset, extraPull: 0 };
  }

  const waitingCars = [
    buildWaitCar({ color: '#D64C3B', style: 'sedan',  rotY: 0,            laneAxis: 'x', laneSign: -1, laneOffset:  2.65 }),
    buildWaitCar({ color: '#3F86B5', style: 'suv',    rotY: Math.PI,      laneAxis: 'x', laneSign:  1, laneOffset: -2.65 }),
    buildWaitCar({ color: '#539478', style: 'pickup', rotY: Math.PI / 2,  laneAxis: 'z', laneSign:  1, laneOffset:  2.65 }),
    buildWaitCar({ color: '#E8EDF2', style: 'sedan',  rotY: -Math.PI / 2, laneAxis: 'z', laneSign: -1, laneOffset: -2.65 }),
  ];

  let lastGeomSig = '';
  let theta = -Math.PI * 0.6;
  let _lastTime = 0;

  return {
    update(state, sweep, timeSec) {
      const dt = Math.min(0.05, Math.max(0, timeSec - _lastTime));
      _lastTime = timeSec;

      const rOuter = sweep.rOuterFt * UNITS_PER_FT;
      const rLaneIn = sweep.rLaneInnerFt * UNITS_PER_FT;
      const rIsland = sweep.rIslandFt * UNITS_PER_FT;
      const rFront = Math.max(rLaneIn + 0.5, sweep.rFrontOuterFt * UNITS_PER_FT);
      const rInner = Math.max(1.5, sweep.rInnerWheelFt * UNITS_PER_FT);

      const sig = `${rOuter.toFixed(2)}_${rLaneIn.toFixed(2)}_${rIsland.toFixed(2)}_${rInner.toFixed(2)}_${rFront.toFixed(2)}`;
      if (sig !== lastGeomSig) {
        ringMesh.geometry.dispose();
        ringMesh.geometry = new THREE.RingGeometry(rLaneIn, rOuter, 60).rotateX(-Math.PI / 2);
        outerStripe.geometry.dispose();
        outerStripe.geometry = new THREE.RingGeometry(rOuter - 0.35, rOuter - 0.12, 60).rotateX(-Math.PI / 2);
        apronMesh.geometry.dispose();
        apronMesh.geometry = new THREE.RingGeometry(rIsland, rLaneIn, 60).rotateX(-Math.PI / 2);
        apronLip.geometry.dispose();
        apronLip.geometry = new THREE.TorusGeometry(rLaneIn, 0.12, 6, 60).rotateX(Math.PI / 2);

        const apronW = Math.max(0.4, rLaneIn - rIsland);
        const apronMid = (rLaneIn + rIsland) * 0.5;
        paverLines.forEach(({ mesh, ang }) => {
          mesh.scale.x = apronW;
          mesh.position.x = Math.cos(ang) * apronMid;
          mesh.position.z = Math.sin(ang) * apronMid;
        });

        // Exact half-angle where each 10-unit-wide road meets the outer curb circle
        const roadHalfAngle = Math.asin(Math.min(0.85, 5.15 / rOuter));
        const curbStart = Math.asin(Math.min(0.85, 5.0 / rOuter));
        const curbSpan = Math.max(0.08, Math.PI / 2 - curbStart * 2);

        // Exact tangent coordinate where straight approach sidewalks meet the 3D curved corner sidewalks
        const slabEdge = SLAB * 0.5;
        const arcInnerR = rOuter + 0.20;
        const arcOuterR = rOuter + 2.80;
        const arcInnerZ = Math.sqrt(Math.max(16, Math.pow(arcInnerR, 2) - Math.pow(5.15, 2)));
        const straightStart = Math.max(rOuter + 0.05, arcInnerZ - 0.30);
        const straightLen = Math.max(1.0, slabEdge - straightStart);
        const straightCenter = straightStart + straightLen * 0.5;

        const clStart = rOuter + 7.4;
        const clLen = Math.max(0.8, slabEdge - clStart);
        const clCenter = clStart + clLen * 0.5;

        for (let i = 0; i < 4; i++) {
          approachGroups[i].position.z = rOuter + 0.15;

          const ws = walkSegs[i];
          ws.walkA.scale.z = straightLen / 14.5;
          ws.walkA.position.z = straightCenter;
          ws.curbA.scale.z = straightLen / 14.5;
          ws.curbA.position.z = straightCenter;
          ws.gutterA.scale.z = straightLen / 14.5;
          ws.gutterA.position.z = straightCenter;

          ws.walkB.scale.x = straightLen / 14.5;
          ws.walkB.position.x = straightCenter;
          ws.curbB.scale.x = straightLen / 14.5;
          ws.curbB.position.x = straightCenter;
          ws.gutterB.scale.x = straightLen / 14.5;
          ws.gutterB.position.x = straightCenter;

          ws.centerLine.scale.z = clLen / 8.0;
          ws.centerLine.position.z = clCenter;

          quarterArcs[i].geometry.dispose();
          quarterArcs[i].geometry = buildArcExtrusion(
            arcInnerR,
            arcOuterR,
            roadHalfAngle,
            Math.PI / 2 - roadHalfAngle,
            0.24,
            22
          );

          quarterCurbs[i].geometry.dispose();
          quarterCurbs[i].geometry = new THREE.TorusGeometry(
            rOuter,
            0.24,
            6,
            22,
            curbSpan
          ).rotateX(Math.PI / 2);
          quarterCurbs[i].rotation.y = curbStart;
        }

        islandBase.geometry.dispose();
        islandBase.geometry = new THREE.CylinderGeometry(rIsland, rIsland + 0.25, 0.72, 40);
        islandGrass.geometry.dispose();
        islandGrass.geometry = new THREE.CylinderGeometry(Math.max(1.5, rIsland - 0.35), Math.max(1.7, rIsland - 0.2), 0.32, 40);
        sweepRibbon.geometry.dispose();
        sweepRibbon.geometry = new THREE.RingGeometry(Math.min(rInner, rFront - 0.5), rFront, 60).rotateX(-Math.PI / 2);

        chevrons.forEach((ch) => {
          ch.group.position.set(Math.cos(ch.ang) * (rIsland - 0.55), 0, Math.sin(ch.ang) * (rIsland - 0.55));
        });
        lastGeomSig = sig;
      }

      apronMesh.visible = state.showApronHighlight;
      paverLineGroup.visible = state.showApronHighlight;
      sweepRibbon.visible = state.showSweep;
      sweepMat.color.set(sweep.isCurbStrike ? '#F04E40' : sweep.isTight ? '#F2B83B' : '#2FB7C4');
      sweepMat.opacity = sweep.isCurbStrike ? 0.44 : 0.34;
      sweepMat.depthTest = !sweep.isCurbStrike;

      if (state.autoDrive) {
        theta += dt * 0.52;
      }
      beaconPivot.rotation.y = timeSec * 1.15;

      const rSteer = sweep.rSteerFt * UNITS_PER_FT;
      const cabX = Math.cos(theta) * rSteer;
      const cabZ = -Math.sin(theta) * rSteer;
      tractorGroup.position.set(cabX, Y_ROAD, cabZ);
      const cabHeading = theta + Math.PI * 0.5;
      tractorGroup.rotation.y = cabHeading;

      const hasTrailer = sweep.veh.trailerLenFt > 0;
      trailerGroup.visible = hasTrailer;
      if (hasTrailer) {
        const tLenU = sweep.veh.trailerLenFt * UNITS_PER_FT;
        const tWbU = sweep.veh.trailerWbFt * UNITS_PER_FT;
        trBox.scale.set(tLenU, 1, 1);
        trStripe.scale.set(tLenU, 1, 1);
        trShadow.scale.set(tLenU + 0.4, 1, 1);
        trBox.position.x = -tLenU * 0.5 + 0.8;
        trStripe.position.x = trBox.position.x;
        trShadow.position.x = trBox.position.x;
        trWheelL.position.set(-tWbU + 0.8, 0.45, -1.04);
        trWheelR.position.set(-tWbU + 0.8, 0.45, 1.04);
        trWheelL2.position.set(-tWbU - 0.15, 0.45, -1.04);
        trWheelR2.position.set(-tWbU - 0.15, 0.45, 1.04);

        const hitchX = cabX - Math.cos(cabHeading) * 2.15;
        const hitchZ = cabZ + Math.sin(cabHeading) * 2.15;
        trailerGroup.position.set(hitchX, Y_ROAD, hitchZ);
        trailerGroup.rotation.y = cabHeading - sweep.hitchAngleRad * 0.82;
      }

      // Dynamic Yield-to-Circulating Gap Check positioned cleanly behind the procedural crosswalk!
      const baseStopDist = Math.min(31.8, rOuter + 7.2);
      for (let i = 0; i < waitingCars.length; i++) {
        const wc = waitingCars[i];
        const carRefX = wc.laneAxis === 'x' ? wc.laneSign * baseStopDist : wc.laneOffset;
        const carRefZ = wc.laneAxis === 'z' ? wc.laneSign * baseStopDist : wc.laneOffset;
        const distTruck = Math.hypot(cabX - carRefX * 0.72, cabZ - carRefZ * 0.72);
        const shouldYield = distTruck < 18.5;
        const targetPull = shouldYield ? 0.0 : -1.1; // creeps slightly forward when gap opens
        wc.extraPull += (targetPull - wc.extraPull) * Math.min(1, dt * 3.0);

        const d = baseStopDist + wc.extraPull;
        if (wc.laneAxis === 'x') {
          wc.group.position.set(wc.laneSign * d, Y_ROAD, wc.laneOffset);
        } else {
          wc.group.position.set(wc.laneOffset, Y_ROAD, wc.laneSign * d);
        }
        wc.brakeMat.color.set(shouldYield ? '#FF3B30' : '#7A241E');
      }
    },
  };
}
