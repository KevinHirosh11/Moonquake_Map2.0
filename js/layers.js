import {
  apolloObjects,
  shallowObjects,
  deepObjects,
  impactObjects,
  pulseRings
} from './markers.js';

function setObjectsVisible(objects, visible) {
  objects.forEach((object) => {
    object.visible = visible;
  });
}

function setPulseVisibility(type, visible) {
  pulseRings.forEach((pulse) => {
    if (pulse.type === type) {
      pulse.object.visible = visible;
    }
  });
}

export function initLayerControls() {
  const showApollo = document.getElementById('show-apollo');
  if (showApollo) {
    showApollo.addEventListener('change', (event) => {
      setObjectsVisible(apolloObjects, event.target.checked);
    });
  }

  const showShallow = document.getElementById('show-shallow');
  if (showShallow) {
    showShallow.addEventListener('change', (event) => {
      setObjectsVisible(shallowObjects, event.target.checked);
      setPulseVisibility('shallow', event.target.checked);
    });
  }

  const showDeep = document.getElementById('show-deep');
  if (showDeep) {
    showDeep.addEventListener('change', (event) => {
      setObjectsVisible(deepObjects, event.target.checked);
      setPulseVisibility('deep', event.target.checked);
    });
  }

  const showImpact = document.getElementById('show-impact');
  if (showImpact) {
    showImpact.addEventListener('change', (event) => {
      setObjectsVisible(impactObjects, event.target.checked);
      setPulseVisibility('artificial_impact', event.target.checked);
    });
  }
}