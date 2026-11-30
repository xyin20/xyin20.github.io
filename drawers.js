for (const drawer of document.querySelectorAll('.drawer')) {
  const front = drawer.querySelector('.drawer-front');
  const handle = drawer.querySelector('.drawer-handle');
  let pull;
  let suppressClick = false;

  front.addEventListener('pointerdown', () => { suppressClick = false; }, true);

  front.addEventListener('click', (event) => {
    if (suppressClick && event.detail > 0) {
      suppressClick = false;
      event.preventDefault();
    }
  });

  handle.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;

    pull = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      wasOpen: drawer.open,
    };
    drawer.dataset.pulling = '';
    handle.setPointerCapture(event.pointerId);
  });

  handle.addEventListener('pointermove', (event) => {
    if (pull?.pointerId !== event.pointerId) return;

    const delta = event.clientY - pull.startY;
    const offset = pull.wasOpen ? Math.max(-18, Math.min(0, delta)) : Math.min(18, Math.max(0, delta));
    drawer.style.setProperty('--drag-offset', `${offset}px`);
  });

  function finishPull(event, released) {
    if (pull?.pointerId !== event.pointerId) return;

    if (released) {
      const delta = event.clientY - pull.startY;
      const intendedDistance = pull.wasOpen ? -delta : delta;
      suppressClick = Math.hypot(event.clientX - pull.startX, delta) > 7;
      if (intendedDistance >= 24) drawer.open = !pull.wasOpen;
    }

    pull = undefined;
    delete drawer.dataset.pulling;
    drawer.style.removeProperty('--drag-offset');
  }

  handle.addEventListener('pointerup', (event) => finishPull(event, true));
  handle.addEventListener('pointercancel', (event) => finishPull(event, false));
  handle.addEventListener('lostpointercapture', (event) => finishPull(event, false));
}

function openLinkedDrawer() {
  const target = document.getElementById(window.location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}

openLinkedDrawer();
window.addEventListener('hashchange', openLinkedDrawer);
