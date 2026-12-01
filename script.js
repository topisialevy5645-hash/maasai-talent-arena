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
// PAYMENT RESULT SCREEN ELEMENTS
const paymentResultScreen =
  document.getElementById('paymentResultScreen');

const paymentResultIcon =
  document.getElementById('paymentResultIcon');

const paymentResultTitle =
  document.getElementById('paymentResultTitle');

const paymentResultMessage =
  document.getElementById('paymentResultMessage');

const paymentResultStatus =
  document.getElementById('paymentResultStatus');

const paymentResultButton =
  document.getElementById('paymentResultButton');

  const paymentModalContainer =
  voteModal.querySelector('.modal');

// DISPLAY PAYMENT RESULT
function showPaymentResult(type, title, message, status) {

  paymentModalContainer.classList.add('payment-result-active');

  paymentResultScreen.className =
    `payment-result-screen active ${type}`;

  if (type === 'success') {
    paymentResultIcon.innerHTML =
      '<i class="fas fa-check"></i>';
  } else if (type === 'failed') {
    paymentResultIcon.innerHTML =
      '<i class="fas fa-times"></i>';
  } else {
    paymentResultIcon.innerHTML =
      '<i class="fas fa-clock"></i>';
  }
  paymentResultButton.textContent =
  type === 'success' ? 'DONE' :
  type === 'failed' ? 'TRY AGAIN' :
  'CLOSE';
  paymentResultTitle.textContent = title;
  paymentResultMessage.textContent = message;
  paymentResultStatus.textContent = status;

}

// RESET PAYMENT RESULT
function resetPaymentResult() {

  paymentModalContainer.classList.remove('payment-result-active');

  paymentResultScreen.className = 'payment-result-screen';

}
// CLOSE PAYMENT RESULT
paymentResultButton.addEventListener('click', () => {
  hideVoteModal();
  resetPaymentResult();
});
let selectedContestant = 'Sophie Nkoiyo';
let selectedContestantId = '';
const contestantIds = {};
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
resetPaymentResult();
  const keepSelectedId =
    selectedContestant === name && selectedContestantId;

  selectedContestant = name;

  selectedContestantId = keepSelectedId
    ? selectedContestantId
    : (contestantIds[name] || '');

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

    showPaymentResult(
  'pending',
  'WAITING FOR PAYMENT',
  `An M-PESA prompt has been sent to ${phone}. Enter your PIN to pay KSh ${amount.toLocaleString('en-KE')}. We are waiting for confirmation.`,
  'AWAITING M-PESA CONFIRMATION'
);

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

  showPaymentResult(
    'success',
    'PAYMENT SUCCESSFUL!',
    `${statusResult.vote_count} votes have been confirmed for ${selectedContestant}. Thank you for supporting Maasai talent.`,
    'VERIFIED BY M-PESA'
  );

  paymentFinished = true;
  break;
}

       if (statusResult.status === 'failed') {

  showPaymentResult(
    'failed',
    'PAYMENT FAILED!',
    'Your payment was not successful. No votes have been added. Please try again.',
    'PAYMENT NOT SUCCESSFUL'
  );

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

  showPaymentResult(
    'pending',
    'PAYMENT STILL PROCESSING',
    'Your M-PESA payment has not yet been confirmed. Your votes have not been counted yet. Please check again shortly. Do not make another payment while this one is being verified.',
    'AWAITING M-PESA CONFIRMATION'
  );

}
  } catch (error) {
    modalFeedback.textContent =
      error.message ||
      'Unable to send payment request. Please try again.';
  } finally {
    confirmVote.disabled = false;
  }
});



// COMPETITION COUNTDOWN — LOAD DATE FROM SUPABASE

let competitionEnd = null;

function updateCountdown() {

  if (!competitionEnd) return;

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
    Math.floor(distance / (1000 * 60 * 60 * 24)),
    Math.floor((distance / (1000 * 60 * 60)) % 24),
    Math.floor((distance / (1000 * 60)) % 60),
    Math.floor((distance / 1000) % 60)
  ];

  ids.forEach((id, index) => {
    document.getElementById(id).textContent =
      String(values[index]).padStart(2, '0');
  });

}


// LOAD EVENT DATE FROM CLOUDFLARE WORKER / SUPABASE

async function loadCompetitionDate() {

  try {

    const response = await fetch(
      'https://floral-snowflake-eb6c.topisialevy5645.workers.dev/api/settings/countdown'
    );

    if (!response.ok) {
      throw new Error('Could not load competition date');
    }

    const data = await response.json();

    if (
      !data.success ||
      !data.event_date ||
      !Number.isFinite(new Date(data.event_date).getTime())
    ) {
      throw new Error('Invalid competition date from Supabase');
    }

    competitionEnd = new Date(data.event_date).getTime();

    updateCountdown();

    console.log('Competition date loaded from Supabase:', data.event_date);

  } catch (error) {

    console.error('COUNTDOWN LOAD ERROR:', error);

    document.querySelector(
      '.countdown-heading strong'
    ).textContent = 'Countdown temporarily unavailable';

  }

}


// START COUNTDOWN

loadCompetitionDate();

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
let featuredContestantManuallySelected = false;
const VOTES_API =
  'https://floral-snowflake-eb6c.topisialevy5645.workers.dev/api/contestants/votes';

let liveContestants = [];

// Contestants are managed through Supabase.
// No built-in or sample contestants.
const categoryContestants = {};

// LOAD LIVE CONTESTANT VOTES
async function loadLiveContestants() {
  try {
    const response = await fetch(VOTES_API);
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error('Could not load live votes');
    }

    liveContestants = result.contestants.filter(c => c.is_active === true);

    console.log('Live contestant votes loaded:', liveContestants);

  } catch (error) {
    console.error('Live vote loading error:', error);
  }
}
// UPDATE FEATURED CONTESTANT FROM SUPABASE
function updateFeaturedContestant(categoryName) {
  const featuredName = document.getElementById('featuredName');
  const featuredCategory = document.getElementById('featuredCategory');
  const featuredImage = document.getElementById('featuredImage');

  const contestants = liveContestants.filter(c =>
    c.category?.trim().toLowerCase() ===
    categoryName.trim().toLowerCase()
  );

  // No active contestants in this category
  if (contestants.length === 0) {
    selectedContestant = '';
    selectedContestantId = '';

    featuredName.textContent = 'No contestant registered';
    featuredCategory.textContent = categoryName;

    featuredImage.removeAttribute('src');
    featuredImage.hidden = true;

    voteButton.disabled = true;
    return;
  }

  // Select the contestant with the highest votes
  const topContestant = contestants.reduce((top, current) =>
    Number(current.total_votes || 0) >
    Number(top.total_votes || 0) ? current : top
  );

  selectedContestant = topContestant.name;
  selectedContestantId = topContestant.id;

  featuredName.textContent = topContestant.name;
  featuredCategory.textContent = topContestant.category;

  if (topContestant.photo) {
    featuredImage.src = topContestant.photo;
    featuredImage.hidden = false;
  } else {
    featuredImage.removeAttribute('src');
    featuredImage.hidden = true;
  }

  voteButton.disabled = false;
}
// RENDER CONTESTANTS

function renderCategoryContestants(categoryName) {

  const databaseContestants = liveContestants
  .filter(c =>
  String(c.category || '').trim().toLowerCase() ===
  categoryName.trim().toLowerCase()
)
  .map(c => ({
    id: c.id,
    name: c.name,
    location: '',
    votes: Number(c.total_votes) || 0,
    image: c.photo || ''
  }));
const contestants = databaseContestants;

  // Sort alphabetically before voting
  contestants.sort((a, b) => a.name.localeCompare(b.name));

  topContestants.innerHTML = '';
  if (contestants.length === 0) {
  topContestants.innerHTML = `
    <p style="text-align:center;padding:25px;color:#aaa;">
      No contestants registered yet.
    </p>
  `;
  return;
}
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
  <span class="rank">${String(index + 1).padStart(2, '0')}</span>

  <img
    src="${contestant.image}"
    alt="${contestant.name}"
    style="width:55px;height:55px;object-fit:cover;border-radius:50%;"
  >

  <div style="flex:1;min-width:0;">
    <strong style="display:block;color:#fff;">
      ${contestant.name}
    </strong>

    <div style="
      margin-top:6px;
      width:100%;
      overflow-x:auto;
      white-space:nowrap;
      scrollbar-width:none;
    ">
      <span style="
        display:inline-block;
        color:#d9a441;
        font-size:11px;
        font-weight:700;
        white-space:nowrap;
      ">${categoryName}</span>
    </div>

    <div style="
      display:inline-flex;
      align-items:center;
      gap:6px;
      margin-top:8px;
      padding:5px 10px;
      border-radius:30px;
      background:linear-gradient(135deg,rgba(245,184,46,.18),rgba(217,164,65,.06));
      border:1px solid rgba(245,184,46,.45);
      color:#f5c96a;
      font-size:8px;
      font-weight:800;
      letter-spacing:1.3px;
      white-space:nowrap;
      box-shadow:0 0 10px rgba(245,184,46,.08);
    ">
      <i class="fas fa-certificate"></i>
      OFFICIAL CONTESTANT
    </div>
  </div>

  <div style="text-align:right;min-width:65px;">
    <strong style="color:#f5b82e;font-size:18px;">
      ${contestant.votes.toLocaleString('en-KE')}
    </strong>

    <small style="display:block;color:#a6a6b2;font-size:10px;letter-spacing:1px;">
      VOTES
    </small>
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
   featuredContestantManuallySelected = false;
leaderboardTitle.textContent = `🏆 ${selectedCategory}`;


updateFeaturedContestant(selectedCategory);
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
  updateFeaturedContestant(selectedCategory);
  renderCategoryContestants(selectedCategory);
});

// AUTOMATIC LIVE VOTE REFRESH EVERY 30 SECONDS
setInterval(async () => {
  await loadLiveContestants();

  renderCategoryContestants(selectedCategory);

  if (!featuredContestantManuallySelected) {
    updateFeaturedContestant(selectedCategory);
  }
}, 30000);
console.log('Top contestants element:', topContestants);
// SELECT CONTESTANT FROM LEADERBOARD

topContestants.addEventListener('click', event => {

  const row = event.target.closest('.contestant-row');

  if (!row || !topContestants.contains(row)) return;

  const name = row.dataset.name;

  selectedContestant = name;
  selectedContestantId = row.dataset.id || contestantIds[name] || '';
  featuredContestantManuallySelected = true;

  // Update Cast Your Vote panel
  document.getElementById('featuredName').textContent = name;

  document.getElementById('featuredCategory').textContent =
    row.dataset.category;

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