window.FCL_DEFAULT = {
 "snippets": [
  {
   "id": "loop",
   "title": "Loop",
   "category": "Loop",
   "target": "selected",
   "code": "loopOut(\"cycle\"); // @loop",
   "controls": []
  },
  {
   "id": "x2",
   "title": "Time",
   "category": "Motion",
   "target": "selected",
   "code": "var factor = 100; // @slider -700 700\ntime * factor;",
   "controls": []
  },
  {
   "id": "x4",
   "title": "Sin Time",
   "category": "Motion",
   "target": "selected",
   "code": "var speed = 3000; // @slider 0 5000\nMath.sin(time) * speed;",
   "controls": []
  },
  {
   "id": "x6",
   "title": "Wiggle",
   "category": "Motion",
   "target": "position",
   "code": "var freq = 1; // @slider 0 15\nvar amp = 30; // @slider 1 100\nwiggle(freq, amp);",
   "controls": []
  },
  {
   "id": "x7",
   "title": "Wiggle (Scale)",
   "category": "Motion",
   "target": "scale",
   "code": "var freq = 1; // @slider 0 15\nvar amp = 30; // @slider 1 100\nvar s = wiggle(freq, amp)[0];\nvalue.length === 3 ? [s, s, s] : [s, s];",
   "controls": []
  },
  {
   "id": "x8",
   "title": "Bounce",
   "category": "Motion",
   "target": "selected",
   "code": "n = 0;\nif (numKeys > 0) {\n    n = nearestKey(time).index;\n    if (key(n).time > time) n--;\n}\n\nif (n == 0) {\n    value;\n} else {\n    t = time - key(n).time;\n    v = velocityAtTime(key(n).time - thisComp.frameDuration/10);\n\n    amp = 0.04; // @slider 0 0.1\n    freq = 1.8; // @slider 0.5 5\n    decay = 3; // @slider 1 10\n\n    value + v * amp * Math.exp(-decay*t) *\n        Math.sin(freq*t*2*Math.PI);\n}",
   "controls": []
  },
  {
   "id": "x9",
   "title": "Smooth",
   "category": "Motion",
   "target": "selected",
   "code": "var width = 0.2; // @slider 0.1 1\nvar samples = 5; // @slider 1 20\nsmooth(width, samples);",
   "controls": []
  },
  {
   "id": "x10",
   "title": "Look At X",
   "category": "Look",
   "target": "selected",
   "code": "targetLayer = thisComp.layer(\"TARGET\"); // @layer\nsrcPos = thisLayer.toWorld(thisLayer.anchorPoint);\ndstPos = targetLayer.toWorld(targetLayer.anchorPoint);\n\ntry {\n    targetPitch = lookAt(srcPos, dstPos)[0];\n} catch (err) {\n    v = fromWorldVec(dstPos - srcPos);\n    targetPitch = -radiansToDegrees(Math.atan2(v[1], v[2]));\n}\n\ntargetPitch = value + (targetPitch - value + 540) % 360 - 180;\ntrackingAmount = 100; // @slider 0 100\nlinear(trackingAmount/100, 0, 1, value, targetPitch);",
   "controls": []
  },
  {
   "id": "x11",
   "title": "Look At Y",
   "category": "Look",
   "target": "selected",
   "code": "targetLayer = thisComp.layer(\"TARGET\"); // @layer\ntargetPosition = targetLayer.toWorld(targetLayer.anchorPoint);\ncameraPosition = thisLayer.toWorld(thisLayer.anchorPoint);\n\ndx = targetPosition[0] - cameraPosition[0];\ndz = targetPosition[2] - cameraPosition[2];\n\ntargetYaw = Math.atan2(dx, dz) * 180 / Math.PI;\ntrackingAmount = 100; // @slider 0 100\nlinear(trackingAmount/100, 0, 1, value, targetYaw);",
   "controls": []
  },
  {
   "id": "x12",
   "title": "Look At Z",
   "category": "Look",
   "target": "rotation",
   "code": "target = thisComp.layer(\"TARGET\"); // @layer\nmyPos = toWorld(anchorPoint);\ntargetPos = target.toWorld(target.anchorPoint);\ndelta = targetPos - myPos;\n\n-radiansToDegrees(Math.atan2(delta[0], delta[1])) + 180;",
   "controls": []
  },
  {
   "id": "x13",
   "title": "Look Cam",
   "category": "Look",
   "target": "position",
   "code": "targetLayer = thisComp.layer(\"TARGET\"); // @layer\ntargetPosition = targetLayer.toWorld(targetLayer.anchorPoint);\n\nvar strength = 100; // @slider 0 100\nlinear(strength/100, 0, 1, value, targetPosition);",
   "controls": []
  },
  {
   "id": "x14",
   "title": "Parent %",
   "category": "Link",
   "target": "position",
   "code": "target = thisComp.layer(\"TARGET\"); // @layer\nstrength = 0.20; // @slider 0 1\ndelta = target.position - target.position.valueAtTime(0);\n\nvalue + delta * strength;",
   "controls": []
  },
  {
   "id": "x15",
   "title": "Effective P",
   "category": "Effectors",
   "target": "position",
   "code": "ctl = thisComp.layer(\"TARGET\"); // @layer\ntargetAxis = \"y\";\nnearDist = 600; // @slider 0 2000\nfarDist = 0; // @slider 0 2000\nstartValue = 400; // @slider 0 2000\nendValue = 800; // @slider 0 2000\n\nmyPos = (thisLayer.toWorld) ? thisLayer.toWorld(anchorPoint) : value;\nnullPos = (ctl.toWorld) ? ctl.toWorld([0,0,0]) : ctl.position;\n\ndist = length(myPos - nullPos);\nrange = nearDist - farDist;\nnorm = range === 0 ? 0 : clamp((dist - farDist) / range, 0, 1);\n\nease = norm < 0.5\n    ? 4 * Math.pow(norm, 3)\n    : 1 - Math.pow(-2 * norm + 2, 3) / 2;\n\nanimValue = linear(ease, 0, 1, startValue, endValue);\n\nx = targetAxis === \"x\" ? animValue : value[0];\ny = targetAxis === \"y\" ? animValue : value[1];\nvalue.length === 3 ? [x, y, targetAxis === \"z\" ? animValue : value[2]] : [x, y];",
   "controls": []
  },
  {
   "id": "x16",
   "title": "Effective S",
   "category": "Effectors",
   "target": "scale",
   "code": "targetLayer = thisComp.layer(\"TARGET\"); // @layer\nmaxDistance = 300; // @slider 0 2000\n\nvar near = 20; // @slider 0 400\nnearScale = value.length === 3 ? [near, near, near] : [near, near];\nvar far = 100; // @slider 0 400\nfarScale = value.length === 3 ? [far, far, far] : [far, far];\n\ntargetPos = targetLayer.toWorld(targetLayer.anchorPoint);\nthisPos = thisLayer.toWorld(thisLayer.anchorPoint);\ndistance = length(targetPos - thisPos);\n\nif (maxDistance > 0 && distance <= maxDistance) {\n    progress = distance / maxDistance;\n    linear(progress, 0, 1, nearScale, farScale);\n} else {\n    farScale;\n}",
   "controls": []
  },
  {
   "id": "x17",
   "title": "Effective T",
   "category": "Effectors",
   "target": "opacity",
   "code": "targetLayer = thisComp.layer(\"TARGET\"); // @layer\nmaxDistance = 300; // @slider 0 2000\nnearOpacity = 0; // @slider 0 100\nfarOpacity = 100; // @slider 0 100\n\ntargetPos = targetLayer.toWorld(targetLayer.anchorPoint);\nthisPos = thisLayer.toWorld(thisLayer.anchorPoint);\ndistance = length(targetPos - thisPos);\n\nif (maxDistance > 0 && distance <= maxDistance) {\n    progress = distance / maxDistance;\n    linear(progress, 0, 1, nearOpacity, farOpacity);\n} else {\n    farOpacity;\n}",
   "controls": []
  },
  {
   "id": "x18",
   "title": "Attraction",
   "category": "Effectors",
   "target": "position",
   "code": "var controllerLayer = thisComp.layer(\"CONTROLLER\"); // @layer\nvar force = 100; // @slider -400 400\nvar maxDistance = 500; // @slider 0 2000\n\nvar myPosition = toWorld(anchorPoint);\nvar controllerPosition = controllerLayer.toWorld(controllerLayer.anchorPoint);\n\nvar distanceVector = myPosition - controllerPosition;\nvar distance = length(distanceVector);\n\nif (distance < maxDistance && distance > 0.1) {\n    var falloff = linear(distance, 0, maxDistance, 1, 0);\n    var direction = normalize(distanceVector);\n\n    if (force > 0) {\n        direction = -direction;\n    }\n\n    var finalForce = Math.abs(force);\n    var newPosition = value + direction * finalForce * falloff;\n    newPosition;\n} else {\n    value;\n}",
   "controls": []
  },
  {
   "id": "x19",
   "title": "Gradient Ramp Helper",
   "category": "Helpers",
   "target": "selected",
   "code": "thisLayer.toComp([0,0]) + thisProperty.value;",
   "controls": []
  },
  {
   "id": "x20",
   "title": "Counter Currency",
   "category": "Counter",
   "target": "sourceText",
   "code": "var slider = effect(\"Slider Control\")(\"Slider\").value;\nvar prefix = \"$\";\nvar separator = \",\";\nvar symbolBefore = true;\n\nfunction addSeparators(num, sep) {\n    var s = String(Math.round(Math.abs(num)));\n    var arr = s.split(\"\");\n    var r = \"\";\n    var c = 0;\n\n    for (var i = arr.length - 1; i >= 0; i--) {\n        r = arr[i] + r;\n        c++;\n        if (c % 3 == 0 && i > 0) r = sep + r;\n    }\n\n    return num < 0 ? \"-\" + r : r;\n}\n\nvar formattedNum = addSeparators(slider, separator);\n\nif (prefix) {\n    symbolBefore\n        ? prefix + \" \" + formattedNum\n        : formattedNum + \" \" + prefix;\n} else {\n    formattedNum;\n}",
   "controls": [
    {
     "type": "slider",
     "name": "Slider Control",
     "value": 0
    }
   ]
  },
  {
   "id": "x21",
   "title": "Counter Time",
   "category": "Counter",
   "target": "sourceText",
   "code": "var t = Math.max(0, effect(\"Slider Control\")(\"Slider\").value);\nvar useFrames = false;\n\nvar d = Math.floor(t / 86400);\nvar h = Math.floor((t % 86400) / 3600);\nvar m = Math.floor((t % 3600) / 60);\nvar s = Math.floor(t % 60);\nvar cs = Math.floor((t - Math.floor(t)) * 100);\n\nfunction pad(n) {\n    return (n < 10 ? \"0\" : \"\") + n;\n}\n\nvar res = d > 0\n    ? pad(d) + \":\" + pad(h) + \":\" + pad(m) + \":\" + pad(s)\n    : (h > 0\n        ? pad(h) + \":\" + pad(m) + \":\" + pad(s)\n        : pad(m) + \":\" + pad(s));\n\nif (useFrames) res += \".\" + pad(cs);\nres;",
   "controls": [
    {
     "type": "slider",
     "name": "Slider Control",
     "value": 0
    }
   ]
  },
  {
   "id": "x22",
   "title": "Modulation Position",
   "category": "Modulation",
   "target": "position",
   "code": "var t = time - inPoint;\nvar intensity = 100; // @slider 0 100\nvar freq = 2; // @slider 0 10\nvar amp = 100; // @slider 0 500\n\nvar dx = amp * Math.cos(t * freq);\nvar dy = amp * Math.cos(t * freq + Math.PI/2);\n\nvalue + [dx, dy] * (intensity / 100);",
   "controls": []
  },
  {
   "id": "x23",
   "title": "Modulation Rotation",
   "category": "Modulation",
   "target": "rotation",
   "code": "var t = time - inPoint;\nvar intensity = 100; // @slider 0 100\nvar freq = 2; // @slider 0 10\nvar amp = 100; // @slider 0 500\n\nvar d = amp * Math.cos(t * freq);\n\nvalue + d * (intensity / 100);",
   "controls": []
  },
  {
   "id": "x24",
   "title": "Parallax",
   "category": "Parallax",
   "target": "scale",
   "code": "try {\n    var enabled = true;\n    try { enabled = Boolean(effect(\"Enable\")(\"Checkbox\").value); } catch(e) {}\n    if (!enabled) {\n        value;\n    } else {\n        var refDist = 100;\n        var refScale = 100;\n\n        try { refDist = effect(\"Ref_Distance\")(\"Slider\").value; } catch(e) {}\n        try { refScale = effect(\"Ref_Scale\")(\"Slider\").value; } catch(e) {}\n\n        var cam = thisComp.layer(\"CAMERA\"); // @layer\n        var nullZ = thisLayer.transform.position[2];\n        var camZ = cam.transform.position[2];\n        var currentDist = Math.abs(nullZ - camZ);\n\n        if (currentDist < 0.01) currentDist = 0.01;\n        if (refDist < 0.01) refDist = 0.01;\n\n        var ratio = currentDist / refDist;\n        var newScale = refScale * ratio;\n\n        if (newScale < 0.1) newScale = 0.1;\n        if (newScale > 10000) newScale = 10000;\n\n        value.length === 3 ? [newScale, newScale, newScale] : [newScale, newScale];\n    }\n} catch(err) {\n    value;\n}",
   "controls": []
  }
 ]
};
