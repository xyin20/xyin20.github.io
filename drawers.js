const deskStage = document.querySelector('.desk-stage');
const viewToggle = deskStage.querySelector('.view-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let pinnedFront = false;
let viewFrame;

viewToggle.hidden = false;
deskStage.dataset.interactive = '';

function setDeskView(amount) {
  deskStage.style.setProperty('--desk-progress', amount.toFixed(3));
}

deskStage.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || pinnedFront || reducedMotion.matches) return;

  cancelAnimationFrame(viewFrame);
  if (event.target.closest('.model-front a')) return;

  const pointerY = event.clientY;
  viewFrame = requestAnimationFrame(() => {
    const {top, height} = deskStage.getBoundingClientRect();
    const progress = ((pointerY - top) / height - .34) / .48;
    setDeskView(Math.max(0, Math.min(1, progress)));
  });
});

deskStage.addEventListener('pointerleave', (event) => {
  if (event.pointerType !== 'mouse' || pinnedFront || reducedMotion.matches) return;

  cancelAnimationFrame(viewFrame);
  const lowerEdge = deskStage.getBoundingClientRect().bottom;
  setDeskView(event.clientY >= lowerEdge ? 1 : 0);
});

viewToggle.addEventListener('click', () => {
  cancelAnimationFrame(viewFrame);
  pinnedFront = !pinnedFront;
  viewToggle.setAttribute('aria-pressed', String(pinnedFront));
  if (pinnedFront) setDeskView(1);
  else deskStage.style.removeProperty('--desk-progress');
});

for (const drawer of document.querySelectorAll('.archive-drawer')) {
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
  target.scrollIntoView({block: 'start', behavior: 'instant'});
  target.querySelector('summary')?.focus({preventScroll: true});
  requestAnimationFrame(() => root.classList.remove('following-link'));
}

revealLinkedFile(window.location.hash);
window.addEventListener('hashchange', () => revealLinkedFile(window.location.hash));
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (link?.hash === window.location.hash) revealLinkedFile(link.hash);
});
