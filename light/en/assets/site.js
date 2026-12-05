const mobileMenu = document.querySelector('.mobile-menu');
const navGroups = [...document.querySelectorAll('.nav-group')];
for (const group of navGroups) {
  group.addEventListener('toggle', () => {
    if (!group.open) return;
    for (const other of navGroups) {
      if (other !== group && other.parentElement === group.parentElement) other.open = false;
    }
  });
  group.addEventListener('keydown', event => {
    if (event.key === 'Escape' && group.open) {
      event.stopPropagation();
      group.open = false;
      group.querySelector('summary').focus();
    }
  });
}
mobileMenu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobileMenu.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus();
  }
});
document.addEventListener('click', event => {
  for (const group of navGroups) {
    if (group.open && !group.contains(event.target)) group.open = false;
  }
  if (mobileMenu.open && !mobileMenu.contains(event.target)) mobileMenu.open = false;
});

const composer = document.getElementById('compose');
const copyEmail = document.getElementById('copy-email');
if (copyEmail) {
  const emailLink = document.getElementById('email-link');
  const emailStatus = document.getElementById('copy-email-status');
  copyEmail.hidden = false;
  copyEmail.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(emailLink.textContent);
      emailStatus.textContent = 'The address has been copied.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(emailLink);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      emailStatus.textContent = 'The address is highlighted. Copy it from your keyboard or through the menu.';
    }
  });
}
if (composer) {
  const form = document.getElementById('project-form');
  const draft = document.getElementById('draft-text');
  const status = document.getElementById('draft-status');
  const draftLink = document.getElementById('draft-link');
  const draftOutput = document.getElementById('draft-output');
  const topicSelect = form.elements.namedItem('topic');
  const topics = { instrument:'Analytical instrument software', reference:'Software for measurement standards', upgrade:'Software upgrades' };
  const selectedTopic = new URLSearchParams(location.search).get('topic');
  if (Object.hasOwn(topics, selectedTopic)) topicSelect.value = topics[selectedTopic];

  composer.hidden = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const description = String(data.get('description')).trim();
    if (!description) {
      const input = document.getElementById('project-description');
      input.setCustomValidity('Describe the measurement task.');
      input.reportValidity();
      return;
    }

    const name = String(data.get('name')).trim();
    const topic = String(data.get('topic'));
    const message = ['Good afternoon', '', 'Direction - ' + topic, '', description];
    if (name) message.push('', name);
    draft.value = message.join('\n');

    const email = document.getElementById('email-link').getAttribute('href');
    const subjectLink = email + '?subject=' + encodeURIComponent(topic);
    const messageLink = subjectLink + '&body=' + encodeURIComponent(draft.value);
    const fitsInLink = messageLink.length <= 1800;
    draftLink.href = fitsInLink ? messageLink : subjectLink;
    draftOutput.hidden = false;
    status.textContent = fitsInLink ? '' : 'Copy the text of the draft and paste it into the letter.';
    draftLink.focus();
  });
  form.addEventListener('input', event => {
    if (event.target.id === 'project-description') event.target.setCustomValidity('');
    draftOutput.hidden = true;
  });
  document.getElementById('copy-draft').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      status.textContent = 'Text copied.';
    } catch {
      draft.focus();
      draft.select();
      status.textContent = 'The text is highlighted. Copy it from your keyboard or through the menu.';
    }
  });
}
