const deskScene = document.querySelector('.desk-scene');
const deskEdge = deskScene.querySelector('.desk-edge');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let viewFrame;

deskScene.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || reducedMotion.matches) return;

  cancelAnimationFrame(viewFrame);
  if (event.target.closest('.desktop-surface a')) {
    deskScene.style.removeProperty('--desk-progress');
    return;
  }

  const pointerY = event.clientY;
  viewFrame = requestAnimationFrame(() => {
    const edge = deskEdge.getBoundingClientRect();
    const approach = 125;
    const progress = Math.max(0, Math.min(1, (pointerY - edge.top + approach) / approach));
    deskScene.style.setProperty('--desk-progress', progress.toFixed(3));
  });
});

deskScene.addEventListener('pointerleave', () => {
  cancelAnimationFrame(viewFrame);
  deskScene.style.removeProperty('--desk-progress');
});

for (const drawer of document.querySelectorAll('.archive-drawer')) {
  const front = drawer.querySelector('.drawer-front');
  const handle = drawer.querySelector('.drawer-handle');
  const close = drawer.querySelector('.drawer-close');
  let pull;
  let suppressClick = false;

  function frameOpenDrawer() {
    requestAnimationFrame(async () => {
      await Promise.allSettled(drawer.getAnimations({subtree: true}).map(animation => animation.finished));
      if (!drawer.open) return;

      const bounds = drawer.getBoundingClientRect();
      const spaceNeeded = front.getBoundingClientRect().bottom - window.innerHeight + 24;
      const scrollRoom = bounds.top - 64;
      if (spaceNeeded > 0 && scrollRoom > 0) {
        window.scrollBy({top: Math.min(spaceNeeded, scrollRoom), behavior: reducedMotion.matches ? 'instant' : 'smooth'});
      }
    });
  }

  close.hidden = false;
  close.addEventListener('click', () => {
    drawer.open = false;
    front.focus({preventScroll: true});
  });

  front.addEventListener('pointerdown', () => { suppressClick = false; }, true);

  front.addEventListener('click', (event) => {
    if (suppressClick && event.detail > 0) {
      suppressClick = false;
      event.preventDefault();
      return;
    }

    if (drawer.open) return;
    frameOpenDrawer();
    if (event.detail === 0) requestAnimationFrame(() => {
      if (drawer.open) close.focus({preventScroll: true});
    });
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
    const offset = pull.wasOpen ? Math.max(-27, Math.min(0, delta)) : Math.min(34, Math.max(0, delta));
    drawer.style.setProperty('--drag-offset', `${offset}px`);
  });

  function finishPull(event, released) {
    if (pull?.pointerId !== event.pointerId) return;

    if (released) {
      const delta = event.clientY - pull.startY;
      const intendedDistance = pull.wasOpen ? -delta : delta;
      suppressClick = Math.hypot(event.clientX - pull.startX, delta) > 7;
      if (intendedDistance >= 24) {
        drawer.open = !pull.wasOpen;
        if (drawer.open) frameOpenDrawer();
      }
    }

    pull = undefined;
    delete drawer.dataset.pulling;
    drawer.style.removeProperty('--drag-offset');
  }

  handle.addEventListener('pointerup', (event) => finishPull(event, true));
  handle.addEventListener('pointercancel', (event) => finishPull(event, false));
  handle.addEventListener('lostpointercapture', (event) => finishPull(event, false));
}

function revealLinkedFile(hash) {
  const target = document.getElementById(hash.slice(1));
  const closedDetails = [];
  for (let details = target?.closest('details'); details; details = details.parentElement.closest('details')) {
    if (!details.open) closedDetails.push(details);
  }
  if (!closedDetails.length) return;

  const root = document.documentElement;
  root.classList.add('following-link');
  for (const details of closedDetails.reverse()) details.open = true;
  const control = target.querySelector(target.matches('.archive-drawer') ? '.drawer-close' : ':scope > summary');
  control?.focus({preventScroll: true});
  target.scrollIntoView({block: 'start', behavior: 'instant'});
  requestAnimationFrame(() => root.classList.remove('following-link'));
}

revealLinkedFile(window.location.hash);
window.addEventListener('hashchange', () => revealLinkedFile(window.location.hash));
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (link?.hash === window.location.hash) revealLinkedFile(link.hash);
});
