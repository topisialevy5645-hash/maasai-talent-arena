// MAASAI TALENT ARENA
// Front-end demonstration.
// Real payments, votes and user accounts require a secure backend.

const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');

const voteModal = document.getElementById('voteModal');
const voteButton = document.getElementById('voteButton');
const closeModal = document.getElementById('closeModal');

const confirmVote = document.getElementById('confirmVote');
const voteQuantity = document.getElementById('voteQuantity');
const voteTotal = document.getElementById('voteTotal');
const votePhone = document.getElementById('votePhone');

const modalTitle = document.getElementById('modalTitle');
const modalFeedback = document.getElementById('modalFeedback');
const toast = document.getElementById('toast');

let selectedContestant = 'Sophie Nkoiyo';
let selectedContestantId = '';
const contestantIds = {
  'TEST CONTESTANT': '7f3a9c21-6b84-4d52-9e17-a8c5f2036b41',
  'TEST CONTESTANT 2': '320a93d1-570f-4109-aaff-587561cfd3ca'
};
const pricePerVote = 20;


// MOBILE NAVIGATION

menuToggle.addEventListener('click', () => {

  const isOpen = mainNav.classList.toggle('open');

  menuToggle.setAttribute(
    'aria-expanded',
    String(isOpen)
  );

  menuToggle.textContent = isOpen ? '×' : '☰';

});


mainNav.querySelectorAll('a').forEach(link => {

  link.addEventListener('click', () => {

    mainNav.classList.remove('open');

    menuToggle.setAttribute(
      'aria-expanded',
      'false'
    );

    menuToggle.textContent = '☰';

  });

});


// TOAST NOTIFICATIONS

function showToast(message) {

  toast.textContent = message;

  toast.classList.add('show');

  window.setTimeout(() => {

    toast.classList.remove('show');

  }, 2600);

}


// OPEN VOTING MODAL

function openVoteModal(name) {

 selectedContestant = name;
selectedContestantId = contestantIds[name] || '';

  modalTitle.textContent = `Vote for ${name}`;

  modalFeedback.textContent = '';

 voteQuantity.value = '';
 votePhone.value = '';

  updateVoteTotal();

  voteModal.classList.add('open');

  voteModal.setAttribute(
    'aria-hidden',
    'false'
  );

}


// CLOSE VOTING MODAL

function hideVoteModal() {

  voteModal.classList.remove('open');

  voteModal.setAttribute(
    'aria-hidden',
    'true'
  );

}


// CALCULATE VOTING TOTAL
function updateVoteTotal() {

  const quantity = Number(voteQuantity.value);

  if (!voteQuantity.value || quantity < 1) {
    voteTotal.textContent = 'KSh 0';
    return;
  }

  voteTotal.textContent =
    `KSh ${(quantity * pricePerVote).toLocaleString('en-KE')}`;

}


// VOTE BUTTON

voteButton.addEventListener('click', () => {

  openVoteModal(
    document.getElementById('featuredName').textContent
  );

});


// CLOSE MODAL BUTTON

closeModal.addEventListener('click', hideVoteModal);


// UPDATE TOTAL WHEN QUANTITY CHANGES

voteQuantity.addEventListener('input', updateVoteTotal);


// CLOSE MODAL WHEN BACKGROUND IS CLICKED

voteModal.addEventListener('click', event => {

  if (event.target === voteModal) {

    hideVoteModal();

  }

});


// CLOSE MODAL USING ESCAPE KEY

document.addEventListener('keydown', event => {

  if (event.key === 'Escape') {

    hideVoteModal();

  }

});

// M-PESA STK PUSH VOTING

confirmVote.addEventListener('click', async () => {
  const phone = votePhone.value.trim();
  const quantity = Number(voteQuantity.value);

  if (!selectedContestantId) {
    modalFeedback.textContent =
      'This contestant is not registered for payment yet.';
    return;
  }

  if (!/^(07|01)\d{8}$/.test(phone)) {
    modalFeedback.textContent =
      'Enter a valid Kenyan phone number, e.g. 0712345678.';
    return;
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
    modalFeedback.textContent =
      'Enter a valid number of votes (1–1000).';
    return;
  }

  const amount = quantity * pricePerVote;

  modalFeedback.textContent =
    'Sending M-Pesa payment request...';

  confirmVote.disabled = true;

  try {
    const response = await fetch(
      'https://floral-snowflake-eb6c.topisialevy5645.workers.dev/api/daraja/stkpush',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contestant_id: selectedContestantId,
          vote_count: quantity,
          phone_number: phone
        })
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || 'Payment request failed.'
      );
    }

    if (!result.payment_id) {
      throw new Error(
        'Payment reference missing. Please contact support.'
      );
    }

    modalFeedback.textContent =
      `M-Pesa prompt sent to ${phone}. Enter your PIN to pay KSh ${amount.toLocaleString('en-KE')}. Waiting for payment confirmation...`;

    // CHECK VERIFIED PAYMENT STATUS
    let paymentFinished = false;

    for (let attempt = 0; attempt < 60; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 3000));

      try {
        const statusResponse = await fetch(
          `https://floral-snowflake-eb6c.topisialevy5645.workers.dev/api/daraja/status?payment_id=${encodeURIComponent(result.payment_id)}`
        );

        const statusResult = await statusResponse.json();

        if (!statusResponse.ok || !statusResult.success) {
          continue;
        }

        if (statusResult.status === 'completed') {
          modalFeedback.textContent =
            `Payment successful! ${statusResult.vote_count} votes have been confirmed. Thank you for supporting ${selectedContestant}.`;

          paymentFinished = true;
          break;
        }

        if (statusResult.status === 'failed') {
          modalFeedback.textContent =
            'Payment failed. No votes have been added. Please try again.';

          paymentFinished = true;
          break;
        }

        modalFeedback.textContent =
          `Payment pending. We are still verifying your M-Pesa payment. Please wait...`;
      } catch (statusError) {
        // Continue checking if a temporary network error occurs.
      }
    }

    if (!paymentFinished) {
      modalFeedback.textContent =
        'Payment still pending. We have not confirmed your votes yet. Please wait and check again shortly. Do not pay again while this payment is being verified.';
    }

  } catch (error) {
    modalFeedback.textContent =
      error.message ||
      'Unable to send payment request. Please try again.';
  } finally {
    confirmVote.disabled = false;
  }
});


// COMPETITION COUNTDOWN
// Change this date to your actual voting deadline.

const competitionEnd = new Date(
  '2027-03-31T23:59:59+03:00'
).getTime();


function updateCountdown() {

  const distance = competitionEnd - Date.now();

  const ids = [
    'days',
    'hours',
    'minutes',
    'seconds'
  ];

  if (distance <= 0) {

    ids.forEach(id => {

      document.getElementById(id).textContent = '00';

    });

    document.querySelector(
      '.countdown-heading strong'
    ).textContent = 'Competition has ended';

    return;

  }

  const values = [

    Math.floor(
      distance / (1000 * 60 * 60 * 24)
    ),

    Math.floor(
      (distance / (1000 * 60 * 60)) % 24
    ),

    Math.floor(
      (distance / (1000 * 60)) % 60
    ),

    Math.floor(
      (distance / 1000) % 60
    )

  ];

  ids.forEach((id, index) => {

    document.getElementById(id).textContent =
      String(values[index]).padStart(2, '0');

  });

}


// START COUNTDOWN

updateCountdown();

window.setInterval(updateCountdown, 1000);


// LOGIN / REGISTRATION BUTTON

document.getElementById('loginBtn').addEventListener('click', () => {

  showToast(
    'Registration and login will be connected to your backend.'
  );

});
// CATEGORY SELECTION → CATEGORY CONTESTANTS

const categoryCards = document.querySelectorAll('.category[data-category]');
const leaderboardTitle = document.getElementById('leaderboardTitle');
const leaderboardSection = document.getElementById('leaderboard');
const topContestants = document.getElementById('topContestants');

let selectedCategory = 'All Categories';
const VOTES_API =
  'https://floral-snowflake-eb6c.topisialevy5645.workers.dev/api/contestants/votes';

let liveContestants = [];
// TEMPORARY SAMPLE CONTESTANTS
// Replace these names and images with real contestants later.

const categoryContestants = {

  'Best Maasai Female TikTok Creator': [
    { name: 'Amina Naserian', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&q=85' },
    { name: 'Naserian Seki', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=160&q=85' },
    { name: 'Purity Lenana', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=160&q=85' }
  ],

  'Best Maasai Male TikTok Creator': [
    { name: 'David Ole Nkai', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'Lenkai Saitoti', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Peter Ntipai', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' }
  ],

  'Maasai MC of the Year': [
    { name: 'Joseph Lemayian', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Michael Sadera', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'Samuel Ole Kori', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' }
  ],

  'Best Maasai Male Gospel Artist': [
    { name: 'Daniel Ole Seki', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'John Naserian', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Peter Kilelu', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' }
  ],

  'Best Maasai Female Gospel Artist': [
    { name: 'Anna Naserian', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&q=85' },
    { name: 'Grace Seki', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=160&q=85' },
    { name: 'Mary Lenana', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=160&q=85' }
  ],

  'Best Osing’olio Loong’ishu Artist': [
    { name: 'Kilelu Ole Nkai', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'Lenkai Ntipai', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Saitoti Lemayian', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' }
  ],

  'Maasai Comedian of the Year': [
    { name: 'David Ntipai', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Joseph Saitoti', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'Lenkai Ole Kori', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' }
  ],

  'Best Maasai Secular Music Artist': [
    { name: 'Kori Lemayian', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'Nkai Sadera', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Saitoti Lenana', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' }
  ],

  'Maasai Digital Content Creator of the Year': [
    { name: 'Amani Naserian', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&q=85' },
    { name: 'David Seki', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Lenana Saitoti', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=160&q=85' }
  ],

  'Maasai DJ of the Year': [
    { name: 'DJ Kilelu', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'DJ Lenkai', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'DJ Saitoti', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' }
  ],

  'Maasai Breakthrough Artist of the Year': [
    { name: 'Amani Ole Nkai', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'Lenana Seki', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Naserian Kilelu', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&q=85' }
  ],

  'Maasai Dancer of the Year': [
    { name: 'Amina Lenana', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&q=85' },
    { name: 'David Saitoti', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Naserian Sadera', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=160&q=85' }
  ],

  'Maasai Male Model of the Year': [
    { name: 'David Lenana', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'Kilelu Seki', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Lenkai Naserian', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' }
  ],

  'Maasai Female Model of the Year': [
    { name: 'Amina Seki', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&q=85' },
    { name: 'Naserian Lenana', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=160&q=85' },
    { name: 'Purity Saitoti', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=160&q=85' }
  ],

  'Miss Narok 2027': [
    { name: 'Amina Naserian', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&q=85' },
    { name: 'Mary Lenana', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=160&q=85' },
    { name: 'Purity Seki', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=160&q=85' }
  ],

  'Miss Kajiado 2027': [
    { name: 'Amina Saitoti', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&q=85' },
    { name: 'Grace Naserian', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=160&q=85' },
    { name: 'Naserian Kori', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=160&q=85' }
  ],

  'Miss Samburu 2027': [
    { name: 'Amina Lenana', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&q=85' },
    { name: 'Mary Naserian', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=160&q=85' },
    { name: 'Purity Sadera', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=160&q=85' }
  ],

  'Mr Narok 2027': [
    { name: 'David Kilelu', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'Joseph Lenana', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Saitoti Naserian', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' }
  ],

  'Mr Kajiado 2027': [
    { name: 'David Sadera', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'Kilelu Lenana', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Lenkai Seki', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' }
  ],

  'Mr Samburu 2027': [
    { name: 'David Naserian', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'Joseph Kori', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Lenana Saitoti', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' }
  ],

  'Best Maasai Videographer/Filmmaker': [
    { name: 'David Ole Kori', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Joseph Saitoti', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'Lenkai Ole Nkai', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' }
  ],

  'Maasai Youth Trailblazer of the Year': [
    { name: 'Amani Kilelu', location: 'Narok', votes: 0, image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85' },
    { name: 'David Ntipai', location: 'Kajiado', votes: 0, image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85' },
    { name: 'Naserian Saitoti', location: 'Samburu', votes: 0, image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&q=85' }
  ]
  ,

  'TEST VOTING CATEGORY': [
    {
      name: 'TEST CONTESTANT',
      location: 'Testing',
      votes: 0,
      image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=85'
    },
    {
      name: 'TEST CONTESTANT 2',
      location: 'Testing',
      votes: 0,
      image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&q=85'
    }
  ]
};
// LOAD LIVE CONTESTANT VOTES
async function loadLiveContestants() {
  try {
    const response = await fetch(VOTES_API);
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error('Could not load live votes');
    }

    liveContestants = result.contestants;

    console.log('Live contestant votes loaded:', liveContestants);

  } catch (error) {
    console.error('Live vote loading error:', error);
  }
}

// RENDER CONTESTANTS

function renderCategoryContestants(categoryName) {

  const databaseContestants = liveContestants
  .filter(c =>
  categoryName === 'TEST VOTING CATEGORY' ||
  String(c.category || '').toLowerCase() === categoryName.toLowerCase()
)
  .map(c => ({
    id: c.id,
    name: c.name,
    location: c.category,
    votes: Number(c.total_votes) || 0,
    image: c.photo || ''
  }));

const contestants = [
  ...(databaseContestants.length
    ? databaseContestants
    : (categoryContestants[categoryName] || []))
];

  // Sort alphabetically before voting
  contestants.sort((a, b) => a.name.localeCompare(b.name));

  topContestants.innerHTML = '';

  contestants.forEach((contestant, index) => {

    const row = document.createElement('div');

    row.className = 'contestant-row';

    row.dataset.name = contestant.name;
    row.dataset.id = contestant.id || contestantIds[contestant.name] || '';
    row.dataset.category = categoryName;
    row.dataset.location = contestant.location;
    row.dataset.votes = contestant.votes;
    row.dataset.image = contestant.image;

    row.style.cssText = `
      display:flex;
      align-items:center;
      gap:12px;
      padding:12px;
      margin-bottom:10px;
      cursor:pointer;
      border-radius:12px;
      background:#171720;
      border:1px solid rgba(255,255,255,.10);
    `;

    row.innerHTML = `
      <span class="rank">${index + 1}</span>

      <img
        src="${contestant.image}"
        alt="${contestant.name}"
        style="width:55px;height:55px;object-fit:cover;border-radius:50%;"
      >

      <div style="flex:1;min-width:0;">
        <strong style="display:block;color:#fff;">${contestant.name}</strong>
        <small style="color:#a6a6b2;">${categoryName} · ${contestant.location}</small>
      </div>

      <div style="text-align:right;">
        <strong style="color:#f5b82e;">${contestant.votes.toLocaleString()}</strong>
        <small style="display:block;color:#a6a6b2;">votes</small>
      </div>
    `;

    topContestants.appendChild(row);

  });

}


// CATEGORY CLICK

categoryCards.forEach(card => {

  card.addEventListener('click', event => {

    event.preventDefault();

    selectedCategory = card.dataset.category;

    leaderboardTitle.textContent = `🏆 ${selectedCategory}`;

    renderCategoryContestants(selectedCategory);

    leaderboardSection.scrollIntoView({
      behavior: 'smooth',
      block: 'center'
    });

    showToast(`${selectedCategory} selected`);

  });

});
// LOAD FIRST CATEGORY WHEN WEBSITE OPENS

selectedCategory = 'Best Maasai Female TikTok Creator';

leaderboardTitle.textContent =
  `🏆 ${selectedCategory}`;

renderCategoryContestants(selectedCategory);
console.log('Contestants rendered:', topContestants.children.length);
loadLiveContestants().then(() => {
  renderCategoryContestants(selectedCategory);
});
// AUTOMATIC LIVE VOTE REFRESH EVERY 30 SECONDS
setInterval(async () => {
  await loadLiveContestants();
  renderCategoryContestants(selectedCategory);
}, 30000);
console.log('Top contestants element:', topContestants);
// SELECT CONTESTANT FROM LEADERBOARD

topContestants.addEventListener('click', event => {

  const row = event.target.closest('.contestant-row');

  if (!row || !topContestants.contains(row)) return;

  const name = row.dataset.name;

  selectedContestant = name;
  selectedContestantId = row.dataset.id || contestantIds[name] || '';
  // Update Cast Your Vote panel
  document.getElementById('featuredName').textContent = name;

  document.getElementById('featuredCategory').textContent =
    `${row.dataset.category} · ${row.dataset.location}`;

  document.getElementById('featuredImage').src =
    row.dataset.image.replace('w=160', 'w=700');

  // Highlight selected contestant
  topContestants.querySelectorAll('.contestant-row').forEach(item => {
    item.classList.remove('selected');
  });

  row.classList.add('selected');

  showToast(`${name} selected`);

});

/* ==========================================
   MAASAI TALENT ARENA — TICKET SELECTION
========================================== */

/* ==========================================
   MAASAI TALENT ARENA — TICKET BOOKING
   Ticket selection + quantity + live total
========================================== */

const ticketButtons = document.querySelectorAll(".ticket-select-btn");

const eventTicketPrices = {
  "Early Bird": 500,
  "Regular": 1000,
  "VIP": 2500,
  "VVIP": 5000
};

let selectedEventTicket = null;
let selectedEventQuantity = 1;

function formatTicketMoney(amount) {
  return amount.toLocaleString("en-KE");
}

ticketButtons.forEach(button => {
  button.addEventListener("click", () => {

    selectedEventTicket = button.dataset.ticket;
    selectedEventQuantity = 1;

    // Reset ticket card selection
    document.querySelectorAll(".ticket-card").forEach(card => {
      card.classList.remove("selected-ticket");
    });

    // Highlight selected ticket
    button.closest(".ticket-card").classList.add("selected-ticket");

    // Reset all ticket buttons
    ticketButtons.forEach(btn => {
      btn.textContent = `SELECT ${btn.dataset.ticket.toUpperCase()}`;
    });

    button.textContent = "✓ SELECTED";

    // Create summary if it doesn't exist
    let bookingMessage = document.getElementById("ticketSelectionMessage");

    if (!bookingMessage) {
      bookingMessage = document.createElement("div");
      bookingMessage.id = "ticketSelectionMessage";
      bookingMessage.className = "ticket-selection-message";

      document.querySelector(".ticket-grid").after(bookingMessage);
    }

    renderTicketSummary();

    bookingMessage.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  });
});

function renderTicketSummary() {

  const bookingMessage = document.getElementById("ticketSelectionMessage");

  if (!bookingMessage || !selectedEventTicket) return;

  const unitPrice = eventTicketPrices[selectedEventTicket];
  const totalPrice = unitPrice * selectedEventQuantity;

  bookingMessage.innerHTML = `
    <div class="ticket-summary-inner">

      <div class="ticket-summary-details">
        <span class="booking-eyebrow">YOUR BOOKING SELECTION</span>

        <h3>${selectedEventTicket} Ticket</h3>

        <p>Price per ticket:
          <strong>KSh ${formatTicketMoney(unitPrice)}</strong>
        </p>

        <div class="ticket-quantity-control">
          <span class="quantity-label">TICKETS</span>

          <div class="quantity-buttons">
            <button type="button" id="decreaseTickets" aria-label="Decrease tickets">−</button>

            <span id="ticketQuantity">${selectedEventQuantity}</span>

            <button type="button" id="increaseTickets" aria-label="Increase tickets">+</button>
          </div>
        </div>

        <div class="ticket-total">
          <span>TOTAL AMOUNT</span>
          <strong>KSh ${formatTicketMoney(totalPrice)}</strong>
        </div>

      </div>

      <button id="continueTicketBooking" class="continue-ticket-btn">
        CONTINUE BOOKING →
      </button>

    </div>
  `;

  // Decrease quantity
  document.getElementById("decreaseTickets").onclick = () => {
    if (selectedEventQuantity > 1) {
      selectedEventQuantity--;
      renderTicketSummary();
    }
  };

  // Increase quantity
  document.getElementById("increaseTickets").onclick = () => {
    if (selectedEventQuantity < 20) {
      selectedEventQuantity++;
      renderTicketSummary();
    }
  };

  // Continue booking
  document.getElementById("continueTicketBooking").onclick = () => {
    alert(
      `Booking Summary\n\n` +
      `Ticket: ${selectedEventTicket}\n` +
      `Quantity: ${selectedEventQuantity}\n` +
      `Price per ticket: KSh ${formatTicketMoney(unitPrice)}\n` +
      `Total: KSh ${formatTicketMoney(totalPrice)}\n\n` +
      `Checkout integration will be connected here.`
    );
  };
}
/* ==========================================
   TABLE BOOKING ENQUIRY MODAL
========================================== */

const tableBookingBtn = document.getElementById("tableBookingBtn");
const tableEnquiryModal = document.getElementById("tableEnquiryModal");
const closeTableEnquiry = document.getElementById("closeTableEnquiry");

if (tableBookingBtn && tableEnquiryModal && closeTableEnquiry) {

  // Open table enquiry
  tableBookingBtn.addEventListener("click", () => {
    tableEnquiryModal.classList.add("active");
    document.body.style.overflow = "hidden";
  });

  // Close table enquiry
  closeTableEnquiry.addEventListener("click", () => {
    tableEnquiryModal.classList.remove("active");
    document.body.style.overflow = "";
  });

  // Close when clicking outside the form box
  tableEnquiryModal.addEventListener("click", (event) => {
    if (event.target === tableEnquiryModal) {
      tableEnquiryModal.classList.remove("active");
      document.body.style.overflow = "";
    }
  });

  // Close with Escape key
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      tableEnquiryModal.classList.remove("active");
      document.body.style.overflow = "";
    }
  });

}

/* ==========================================
   MAASAI TALENT ARENA
   PREMIUM BOOKING DESK — RESERVATION PREVIEW
========================================== */

// IMPORTANT:
// tableEnquiryModal is already declared above.
// Do NOT declare it again here.

const tableEnquiryForm = document.getElementById("tableEnquiryForm");

const reservationConfirmation =
  document.getElementById("reservationConfirmation");

const closeReservationConfirmation =
  document.getElementById("closeReservationConfirmation");

const confirmReservationWhatsApp =
  document.getElementById("confirmReservationWhatsApp");

const editReservationDetails =
  document.getElementById("editReservationDetails");

let pendingReservationMessage = "";
let pendingReservationReference = "";


// CLOSE RESERVATION PREVIEW

function closeReservationPreview() {

  if (reservationConfirmation) {
    reservationConfirmation.classList.remove("active");
  }

  document.body.style.overflow = "";

}


// SUBMIT TABLE ENQUIRY → PREVIEW

if (tableEnquiryForm && reservationConfirmation) {

  tableEnquiryForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const fullName =
      document.getElementById("tableFullName").value.trim();

    const phone =
      document.getElementById("tablePhone").value.trim();

    const tablePackage =
      document.getElementById("tablePackage").value;

    const guests =
      document.getElementById("tableGuests").value;

    const specialRequests =
      document.getElementById("tableSpecialRequests").value.trim();


    // DATE & TIME

    const now = new Date();

    const dateStamp = now.toLocaleDateString("en-KE", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

    const timeStamp = now.toLocaleTimeString("en-KE", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });


    // BOOKING REFERENCE

    const dateCode =
      now.getFullYear() +
      String(now.getMonth() + 1).padStart(2, "0") +
      String(now.getDate()).padStart(2, "0");

    const uniqueCode =
      Math.floor(100000 + Math.random() * 900000);

    pendingReservationReference =
      `MTA-TBL-${dateCode}-${uniqueCode}`;


    // POPULATE PREVIEW

    const previewBookingReference =
      document.getElementById("previewBookingReference");

    const previewClientName =
      document.getElementById("previewClientName");

    const previewClientPhone =
      document.getElementById("previewClientPhone");

    const previewTablePackage =
      document.getElementById("previewTablePackage");

    const previewGuestCount =
      document.getElementById("previewGuestCount");

    const previewSpecialRequests =
      document.getElementById("previewSpecialRequests");


    if (previewBookingReference) {
      previewBookingReference.textContent =
        pendingReservationReference;
    }

    if (previewClientName) {
      previewClientName.textContent = fullName;
    }

    if (previewClientPhone) {
      previewClientPhone.textContent = phone;
    }

    if (previewTablePackage) {
      previewTablePackage.textContent = tablePackage;
    }

    if (previewGuestCount) {
      previewGuestCount.textContent = `${guests} Guests`;
    }

    if (previewSpecialRequests) {
      previewSpecialRequests.textContent =
        specialRequests || "None provided";
    }


    // PREPARE WHATSAPP MESSAGE

    pendingReservationMessage =
`╔════════════════════════════════════╗
       MAASAI TALENT ARENA
         OFFICIAL BOOKING DESK
╚════════════════════════════════════╝

✦ NEW TABLE RESERVATION ENQUIRY

BOOKING REFERENCE
${pendingReservationReference}

STATUS
⏳ PENDING SUBMISSION

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
01. CLIENT INFORMATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Full Name      : ${fullName}
Contact Number : ${phone}
Enquiry Date  : ${dateStamp}
Enquiry Time  : ${timeStamp}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
02. RESERVATION DETAILS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Table Package : ${tablePackage}
Guests       : ${guests}

Special Requests:
${specialRequests || "None provided"}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
03. FINANCIAL RECORD
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Quotation    : Awaiting confirmation
Deposit     : Not received
Balance     : Pending quotation

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
04. MANAGEMENT ACTION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• Review reservation request
• Confirm table availability
• Provide official quotation
• Share payment instructions
• Confirm booking upon approval

━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠ UNCONFIRMED RESERVATION

This is an enquiry only.
No table is reserved and no payment has been received.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
MAASAI TALENT ARENA

OUR CULTURE. OUR PRIDE. OUR STAGE.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;


    // CLOSE FORM & OPEN PREVIEW

    if (tableEnquiryModal) {
      tableEnquiryModal.classList.remove("active");
    }

    reservationConfirmation.classList.add("active");

    document.body.style.overflow = "hidden";

  });

}

/* ==========================================
   WHATSAPP SUBMISSION & PREMIUM RETURN EXPERIENCE
========================================== */

let reservationWhatsAppOpened = false;
let reservationTabWentHidden = false;

if (confirmReservationWhatsApp) {

  confirmReservationWhatsApp.addEventListener("click", function () {

    if (!pendingReservationMessage) return;

    const whatsappURL =
      `https://wa.me/254722833310?text=${encodeURIComponent(
        pendingReservationMessage
      )}`;

    reservationWhatsAppOpened = true;
    reservationTabWentHidden = false;

    window.open(whatsappURL, "_blank");

  });

}


// DETECT RETURN FROM WHATSAPP

document.addEventListener("visibilitychange", function () {

  // Visitor leaves the website
  if (document.visibilityState === "hidden") {

    if (reservationWhatsAppOpened) {
      reservationTabWentHidden = true;
    }

    return;
  }

  // Visitor returns to the website
  if (
    document.visibilityState === "visible" &&
    reservationWhatsAppOpened &&
    reservationTabWentHidden
  ) {

    reservationWhatsAppOpened = false;
    reservationTabWentHidden = false;

    // Close reservation preview
    closeReservationPreview();

    // Close table enquiry modal
    if (tableEnquiryModal) {
      tableEnquiryModal.classList.remove("active");
    }

    // Reset background scrolling
    document.body.style.overflow = "";

    // Return to homepage
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

    // Welcome the visitor back
    showToast(
      "Welcome back! Explore Maasai Talent Arena while your enquiry awaits confirmation."
    );

  }

});


// EDIT RESERVATION

if (editReservationDetails) {

  editReservationDetails.addEventListener("click", function () {

    closeReservationPreview();

    if (tableEnquiryModal) {
      tableEnquiryModal.classList.add("active");
      document.body.style.overflow = "hidden";
    }

  });

}


// CLOSE PREVIEW BUTTON

if (closeReservationConfirmation) {

  closeReservationConfirmation.addEventListener("click", function () {

    closeReservationPreview();

  });

}


// CLOSE PREVIEW BY CLICKING OUTSIDE

if (reservationConfirmation) {

  reservationConfirmation.addEventListener("click", function (event) {

    if (event.target === reservationConfirmation) {
      closeReservationPreview();
    }

  });

}


// ESCAPE KEY

document.addEventListener("keydown", function (event) {

  if (event.key === "Escape") {
    closeReservationPreview();
  }

});

/* ================= HALL OF FAME WINNERS ================= */

const hallOfFameWinners = [
  {
    name: "Naserian K.",
    category: "Maasai Female Creator of the Year",
    year: "2027",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=500&q=80"
  },
  {
    name: "Ole Saitoti",
    category: "Maasai Male Creator of the Year",
    year: "2027",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=500&q=80"
  },
  {
    name: "Nashipai M.",
    category: "Maasai Music Artist of the Year",
    year: "2027",
    image: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=500&q=80"
  },
  {
    name: "Lemayian T.",
    category: "Maasai Videographer / Filmmaker of the Year",
    year: "2027",
    image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=500&q=80"
  },
  {
    name: "Kilel S.",
    category: "Maasai Youth Trailblazer of the Year",
    year: "2027",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=80"
  },
  {
    name: "Sankale M.",
    category: "Maasai Comedian of the Year",
    year: "2027",
    image: "https://images.unsplash.com/photo-1504593811423-6dd665756598?auto=format&fit=crop&w=500&q=80"
  }
];

/* =============== END HALL OF FAME DATA =============== */
/* ============== DISPLAY HALL OF FAME WINNERS ============== */

const hallOfFameContainer = document.getElementById("hallOfFameWinners");

function displayHallOfFame() {
  if (!hallOfFameContainer) return;

  hallOfFameContainer.innerHTML = hallOfFameWinners.map(winner => `
    <article class="hall-of-fame-card">

      <div class="hall-of-fame-card-image">
        <img src="${winner.image}" alt="${winner.name}" loading="lazy">
        <span class="hall-of-fame-winner-badge">
          <i class="fas fa-trophy"></i> WINNER
        </span>
      </div>

      <div class="hall-of-fame-card-content">

        <span class="hall-of-fame-card-year">
          ${winner.year} · FIRST EDITION
        </span>

        <h3>${winner.name}</h3>

        <p class="hall-of-fame-card-category">
          ${winner.category}
        </p>

        <div class="hall-of-fame-card-footer">
          <i class="fas fa-crown"></i>
          <span>MAASAI PEOPLE'S CHOICE AWARDS</span>
        </div>

      </div>

    </article>
  `).join("");
}

displayHallOfFame();

/* ============== END HALL OF FAME DISPLAY ============== */