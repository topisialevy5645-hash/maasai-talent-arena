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

 document.getElementById("continueTicketBooking").onclick = () => {

  document.getElementById("checkoutTicketName").textContent =
    `${selectedEventTicket} Ticket`;

  document.getElementById("checkoutTicketQuantity").textContent =
    `${selectedEventQuantity} Ticket${selectedEventQuantity > 1 ? "s" : ""}`;

  document.getElementById("checkoutTicketTotal").textContent =
    `KSh ${formatTicketMoney(totalPrice)}`;

  document.getElementById("eventCheckoutFeedback").textContent = "";

  document.getElementById("eventCheckoutForm").reset();

  document.getElementById("eventCheckoutModal").classList.add("active");

};
}
// EVENT CHECKOUT MODAL CONTROLS

const eventCheckoutModal = document.getElementById("eventCheckoutModal");
const closeEventCheckout = document.getElementById("closeEventCheckout");

closeEventCheckout.addEventListener("click", () => {
  eventCheckoutModal.classList.remove("active");
});

eventCheckoutModal.addEventListener("click", (event) => {
  if (event.target === eventCheckoutModal) {
    eventCheckoutModal.classList.remove("active");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    eventCheckoutModal.classList.remove("active");
  }
});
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


/* ==========================================
   OFFICIAL HALL OF FAME — SUPABASE RESULTS
========================================== */

const hallOfFameContainer =
  document.getElementById("hallOfFameWinners");

const HALL_OF_FAME_API =
  "https://floral-snowflake-eb6c.topisialevy5645.workers.dev/api/competition/results";

async function displayHallOfFame() {
  if (!hallOfFameContainer) return;

  try {
    const response = await fetch(HALL_OF_FAME_API);
    const data = await response.json();

    if (!response.ok || !data.success || !Array.isArray(data.results)) {
      throw new Error(
        data.message || "Could not load Hall of Fame results."
      );
    }

    hallOfFameContainer.innerHTML = "";

    data.results.forEach(result => {
      const card = document.createElement("article");
      card.className = "hall-of-fame-card";

      const imageArea = document.createElement("div");
      imageArea.className = "hall-of-fame-card-image";

      if (result.photo) {
        const image = document.createElement("img");
        image.src = result.photo;
        image.alt = result.name || result.category;
        image.loading = "lazy";
        imageArea.appendChild(image);
      }

      if (result.name) {
        const badge = document.createElement("span");
        badge.className = "hall-of-fame-winner-badge";

        const isFinalized = data.status === "finalized";

        badge.innerHTML = isFinalized
          ? '<i class="fas fa-trophy"></i> 2027 WINNER'
          : '<i class="fas fa-chart-line"></i> CURRENT LEADER';

        imageArea.appendChild(badge);
      }

      const content = document.createElement("div");
      content.className = "hall-of-fame-card-content";

      const year = document.createElement("span");
      year.className = "hall-of-fame-card-year";
      year.textContent = "2027 · FIRST EDITION";

      const name = document.createElement("h3");
      name.textContent = result.name || "";

      const category = document.createElement("p");
      category.className = "hall-of-fame-card-category";
      category.textContent = result.category;

      const footer = document.createElement("div");
      footer.className = "hall-of-fame-card-footer";

      footer.innerHTML =
        '<i class="fas fa-crown"></i>' +
        "<span>MAASAI PEOPLE'S CHOICE AWARDS</span>";

      content.append(year, name, category);

      if (result.total_votes !== null && result.total_votes !== undefined) {
        const votes = document.createElement("p");
        votes.className = "hall-of-fame-card-votes";
        votes.textContent =
          `${Number(result.total_votes).toLocaleString("en-KE")} VOTES`;

        content.appendChild(votes);
      }

      content.appendChild(footer);
      card.append(imageArea, content);

      hallOfFameContainer.appendChild(card);
    });

    console.log(
      "Hall of Fame loaded:",
      data.status,
      data.results.length,
      "categories"
    );

  } catch (error) {
    console.error("HALL OF FAME ERROR:", error);

    hallOfFameContainer.innerHTML = `
      <p style="text-align:center;padding:25px;color:#aaa;">
        Hall of Fame results are temporarily unavailable.
      </p>
    `;
  }
}

// LOAD HALL OF FAME WHEN WEBSITE OPENS
displayHallOfFame();

// REFRESH HALL OF FAME EVERY 30 SECONDS
window.setInterval(displayHallOfFame, 30000);

/* ============== END OFFICIAL HALL OF FAME ============== */


/* ==========================================
   EVENT TICKET CHECKOUT — M-PESA PAYMENT
========================================== */

const eventCheckoutForm =
  document.getElementById("eventCheckoutForm");

const eventCheckoutPay =
  document.getElementById("eventCheckoutPay");

const eventCheckoutFeedback =
  document.getElementById("eventCheckoutFeedback");

const eventCustomerName =
  document.getElementById("eventCustomerName");

const eventCustomerPhone =
  document.getElementById("eventCustomerPhone");

const EVENT_TICKET_API =
  "https://floral-snowflake-eb6c.topisialevy5645.workers.dev/api/event-tickets";

let ticketQRCodeLibraryLoaded = false;

// LOAD QR CODE LIBRARY
async function loadTicketQRCodeLibrary() {
  if (window.QRCode) {
    ticketQRCodeLibraryLoaded = true;
    return;
  }

  if (!ticketQRCodeLibraryLoaded) {
    ticketQRCodeLibraryLoaded = true;

    const script = document.createElement("script");
    script.src =
      "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";

    document.head.appendChild(script);

    await new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = () => {
        ticketQRCodeLibraryLoaded = false;
        reject(new Error("Could not load QR ticket generator."));
      };
    });
  }
}
// LOAD PREMIUM PDF TICKET GENERATOR
function loadTicketPDFLibrary() {
  return new Promise((resolve, reject) => {

    if (window.jspdf && window.jspdf.jsPDF) {
      resolve(window.jspdf.jsPDF);
      return;
    }

    const script = document.createElement("script");

    script.src =
      "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";

    script.onload = () => {
      if (window.jspdf && window.jspdf.jsPDF) {
        resolve(window.jspdf.jsPDF);
      } else {
        reject(new Error("PDF generator could not be loaded."));
      }
    };

    script.onerror = () =>
      reject(new Error("Could not load the PDF ticket generator."));

    document.head.appendChild(script);
  });
}


// DISPLAY VERIFIED GOLDEN TICKETS
async function displayVerifiedEventTickets(result) {

  await loadTicketQRCodeLibrary();

  let ticketResults =
    document.getElementById("eventTicketResults");

  if (!ticketResults) {
    ticketResults = document.createElement("div");
    ticketResults.id = "eventTicketResults";

    eventCheckoutModal
      .querySelector(".table-enquiry-box")
      .appendChild(ticketResults);
  }

  ticketResults.innerHTML = `
    <div style="
      margin-top:22px;
      padding:20px;
      background:#09090d;
      border:1px solid #c99a3b;
      border-radius:16px;
      color:#fff;
      box-shadow:0 8px 30px rgba(0,0,0,.4);
    ">

      <div style="
        text-align:center;
        margin-bottom:20px;
      ">

        <div style="
          display:inline-block;
          padding:8px 17px;
          border:1px solid #d8ad52;
          border-radius:30px;
          color:#f4cf78;
          background:rgba(212,166,72,.12);
          font-size:11px;
          font-weight:800;
          letter-spacing:2px;
        ">
          ✓ VERIFIED TICKET
        </div>

        <h3 style="
          color:#f0c66c;
          font-family:Georgia,serif;
          font-size:22px;
          margin:17px 0 5px;
          letter-spacing:1px;
        ">
          MAASAI TALENT ARENA
        </h3>

        <p style="
          color:#c9a45a;
          font-size:11px;
          letter-spacing:2px;
          margin:0;
        ">
          MAASAI PEOPLE'S CHOICE AWARDS 2027
        </p>
      </div>

      <div style="
        height:1px;
        background:linear-gradient(to right,transparent,#c99a3b,transparent);
        margin-bottom:15px;
      "></div>


      <div id="eventTicketQRCodeList"></div>

    </div>
  `;

  const qrList =
    document.getElementById("eventTicketQRCodeList");

  const customerName =
    result.booking.customer_name || "Valued Guest";

  const receipt =
    result.booking.mpesa_receipt_number || "Verified";

  result.tickets.forEach(ticket => {

    const ticketCard = document.createElement("div");

    ticketCard.style.cssText = `
      margin-top:20px;
      padding:20px 14px;
      background:linear-gradient(145deg,#242019,#111116 65%);
      border:1px solid #b88b35;
      border-radius:14px;
      text-align:center;
    `;

    const ticketTitle = document.createElement("div");

    ticketTitle.textContent = "GOLDEN ADMISSION TICKET";

    ticketTitle.style.cssText = `
      color:#e9bd62;
      font-size:11px;
      font-weight:800;
      letter-spacing:2px;
      margin-bottom:12px;
    `;

    const heading = document.createElement("h3");

    heading.textContent =
      `${ticket.ticket_type} — Ticket ${ticket.ticket_number}`;

    heading.style.cssText = `
      color:#fff;
      font-family:Georgia,serif;
      font-size:18px;
      margin:8px 0;
    `;

    const holder = document.createElement("p");

    holder.textContent = customerName;

    holder.style.cssText = `
      color:#e5c477;
      font-size:14px;
      font-weight:700;
      margin:10px 0;
    `;

    const qrContainer = document.createElement("div");

    qrContainer.style.cssText = `
      display:flex;
      justify-content:center;
      margin:16px auto;
      padding:12px;
      background:white;
      width:max-content;
      border-radius:8px;
    `;

    const downloadButton = document.createElement("button");

    downloadButton.type = "button";
    downloadButton.textContent =
      "↓ DOWNLOAD GOLDEN TICKET (PDF)";

    downloadButton.style.cssText = `
      display:block;
      width:100%;
      padding:14px 10px;
      margin-top:15px;
      background:linear-gradient(135deg,#f4d17e,#b7832d);
      color:#17120a;
      border:0;
      border-radius:8px;
      font-weight:900;
      font-size:12px;
      letter-spacing:1px;
      cursor:pointer;
    `;

    ticketCard.appendChild(ticketTitle);
    ticketCard.appendChild(heading);
    ticketCard.appendChild(holder);
    ticketCard.appendChild(qrContainer);

// DOWNLOAD INSTRUCTION BELOW QR CODE
const downloadInstruction = document.createElement("p");

downloadInstruction.textContent =
  "CLICK BELOW TO DOWNLOAD YOUR TICKET";

downloadInstruction.style.cssText = `
  color:#f0c66c;
  font-size:11px;
  font-weight:800;
  letter-spacing:1px;
  margin:12px 0;
`;

ticketCard.appendChild(downloadInstruction);
ticketCard.appendChild(downloadButton);

    qrList.appendChild(ticketCard);

    // QR CONTAINS THE ORIGINAL SCANNER TOKEN
    new QRCode(qrContainer, {
      text: ticket.qr_token,
      width: 200,
      height: 200,
      correctLevel: QRCode.CorrectLevel.H
    });

    // DOWNLOAD INDIVIDUAL GOLDEN TICKET
    downloadButton.addEventListener("click", async () => {

      try {

        downloadButton.disabled = true;
        downloadButton.textContent = "PREPARING YOUR GOLDEN TICKET...";

        const JsPDF = await loadTicketPDFLibrary();

        const qrImage =
          qrContainer.querySelector("canvas") ||
          qrContainer.querySelector("img");

        if (!qrImage) {
          throw new Error("Ticket QR code is not ready. Please try again.");
        }

        const qrData =
          qrImage.tagName === "CANVAS"
            ? qrImage.toDataURL("image/png")
            : qrImage.src;

        const pdf = new JsPDF({
  orientation: "landscape",
  unit: "mm",
  format: [160, 90]
});

    
// PREMIUM GOLDEN ENTRY PASS — PDF DESIGN

// Main background
pdf.setFillColor(9, 9, 13);
pdf.rect(0, 0, 160, 90, "F");

// Outer gold frame
pdf.setDrawColor(205, 158, 65);
pdf.setLineWidth(1.3);
pdf.roundedRect(3, 3, 154, 84, 3, 3, "S");

// Inner frame
pdf.setDrawColor(105, 78, 37);
pdf.setLineWidth(0.4);
pdf.roundedRect(6, 6, 148, 78, 2, 2, "S");

// Top gold accent
pdf.setFillColor(205, 158, 65);
pdf.rect(8, 8, 144, 1.5, "F");

// Brand heading
pdf.setTextColor(245, 205, 119);
pdf.setFont("helvetica", "bold");
pdf.setFontSize(15);
pdf.text("MAASAI TALENT ARENA", 12, 19);

pdf.setTextColor(225, 225, 225);
pdf.setFontSize(7);
pdf.text("MAASAI PEOPLE'S CHOICE AWARDS 2027", 12, 25);

// Verified status
pdf.setFillColor(36, 83, 57);
pdf.roundedRect(12, 30, 43, 8, 2, 2, "F");

pdf.setTextColor(225, 255, 232);
pdf.setFontSize(7);
pdf.text("VERIFIED ENTRY", 33.5, 35.3, {
  align: "center"
});

// Ticket type
pdf.setTextColor(245, 205, 119);
pdf.setFontSize(13);
pdf.setFont("helvetica", "bold");
pdf.text(String(ticket.ticket_type || "EVENT TICKET"), 12, 48, {
  maxWidth: 88
});

// Holder details
pdf.setTextColor(225, 225, 225);
pdf.setFont("helvetica", "normal");
pdf.setFontSize(7);
pdf.text("TICKET HOLDER", 12, 57);

pdf.setTextColor(255, 255, 255);
pdf.setFont("helvetica", "bold");
pdf.setFontSize(10);
pdf.text(
  String(result.booking.customer_name || "Guest").substring(0, 38),
  12,
  63,
  { maxWidth: 88 }
);

// Ticket number and receipt
pdf.setTextColor(245, 205, 119);
pdf.setFontSize(7);
pdf.text("TICKET NUMBER", 12, 71);

pdf.setTextColor(255, 255, 255);
pdf.setFontSize(8);
pdf.text(String(ticket.ticket_number), 12, 76);

pdf.setTextColor(245, 205, 119);
pdf.setFontSize(7);
pdf.text("M-PESA RECEIPT", 57, 71);

pdf.setTextColor(255, 255, 255);
pdf.setFontSize(8);
pdf.text(
  String(result.booking.mpesa_receipt_number || "VERIFIED"),
  57,
  76
);

// QR separator
pdf.setDrawColor(145, 108, 48);
pdf.setLineWidth(0.7);
pdf.line(106, 12, 106, 78);

// QR white scanning panel
pdf.setFillColor(255, 255, 255);
pdf.roundedRect(111, 14, 37, 51, 2, 2, "F");

// Large original QR token
pdf.addImage(qrData, "PNG", 113.5, 16.5, 32, 32);

// Scanner instructions
pdf.setTextColor(245, 205, 119);
pdf.setFont("helvetica", "bold");
pdf.setFontSize(7);
pdf.text("SCAN FOR ENTRY", 129.5, 54, {
  align: "center"
});

pdf.setTextColor(210, 210, 210);
pdf.setFont("helvetica", "normal");
pdf.setFontSize(5.5);
pdf.text("PRESENT AT EVENT ENTRANCE", 129.5, 59, {
  align: "center"
});

// Bottom strip
pdf.setDrawColor(145, 108, 48);
pdf.line(10, 80, 150, 80);

pdf.setTextColor(245, 205, 119);
pdf.setFontSize(6);
pdf.text(
  "DISCOVER  |  CELEBRATE  |  EMPOWER",
  80,
  84,
  { align: "center" }
);

// SAVE THE ACTUAL PDF FILE
const safeTicketNumber =
  String(ticket.ticket_number).replace(/[^a-zA-Z0-9_-]/g, "");

pdf.save(`MPCA-Golden-Ticket-${safeTicketNumber}.pdf`);

// Show success only after triggering the PDF save
downloadButton.textContent = "✓ TICKET DOWNLOADED";

      } catch (error) {

        alert(error.message || "Could not download your ticket.");

        downloadButton.textContent =
          "↓ DOWNLOAD GOLDEN TICKET (PDF)";

      } finally {

        downloadButton.disabled = false;

      }

    });

  });

  ticketResults.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

// SUBMIT EVENT TICKET CHECKOUT
if (eventCheckoutForm) {

  eventCheckoutForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!selectedEventTicket) {
      eventCheckoutFeedback.textContent =
        "Please select a ticket first.";
      return;
    }

    const customerName =
      eventCustomerName.value.trim();

    const phone =
      eventCustomerPhone.value.trim();

    if (customerName.length < 2) {
      eventCheckoutFeedback.textContent =
        "Please enter your full name.";
      return;
    }

    if (!/^(?:(?:07|01)\d{8}|254[71]\d{8})$/.test(phone)) {
      eventCheckoutFeedback.textContent =
        "Enter a valid Kenyan M-Pesa number.";
      return;
    }

    if (
      !Number.isInteger(selectedEventQuantity) ||
      selectedEventQuantity < 1 ||
      selectedEventQuantity > 20
    ) {
      eventCheckoutFeedback.textContent =
        "Invalid ticket quantity.";
      return;
    }

    const oldResults =
      document.getElementById("eventTicketResults");

    if (oldResults) oldResults.remove();

    const amount =
      eventTicketPrices[selectedEventTicket] *
      selectedEventQuantity;

    eventCheckoutPay.disabled = true;
    eventCheckoutPay.textContent = "SENDING PAYMENT REQUEST...";

    eventCheckoutFeedback.textContent =
      "Connecting to M-Pesa. Please wait...";

    try {

      // INITIATE TICKET PAYMENT
      const checkoutResponse = await fetch(
        `${EVENT_TICKET_API}/checkout`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            customer_name: customerName,
            phone_number: phone,
            ticket_type: selectedEventTicket,
            quantity: selectedEventQuantity
          })
        }
      );

      const checkoutResult =
        await checkoutResponse.json();

      if (
        !checkoutResponse.ok ||
        !checkoutResult.success ||
        !checkoutResult.booking_id ||
        !checkoutResult.ticket_access_token
      ) {
        throw new Error(
          checkoutResult.message ||
          "Could not initiate ticket payment."
        );
      }

      const bookingId = checkoutResult.booking_id;
      const accessToken =
        checkoutResult.ticket_access_token;

      eventCheckoutFeedback.textContent =
        `M-Pesa prompt sent. Pay KSh ${amount.toLocaleString("en-KE")} on your phone. Waiting for verification...`;

      eventCheckoutPay.textContent =
        "WAITING FOR PAYMENT...";

      // CHECK VERIFIED PAYMENT STATUS
      let paymentFinished = false;

      for (let attempt = 0; attempt < 60; attempt++) {

        await new Promise(resolve =>
          setTimeout(resolve, 3000)
        );

        try {

          const statusResponse = await fetch(
            `${EVENT_TICKET_API}/status`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                booking_id: bookingId,
                ticket_access_token: accessToken
              })
            }
          );

          const statusResult =
            await statusResponse.json();

          if (
            !statusResponse.ok ||
            !statusResult.success
          ) {
            continue;
          }

          if (statusResult.status === "paid") {

            if (
              !Array.isArray(statusResult.tickets) ||
              statusResult.tickets.length !== selectedEventQuantity
            ) {
              throw new Error(
                "Payment is verified, but ticket retrieval is incomplete. Please check your booking again."
              );
            }

            await displayVerifiedEventTickets(statusResult);

// HIDE ALL ORIGINAL BOOKING CONTENT AFTER PAYMENT
eventCheckoutForm.style.display = "none";

const bookingBox =
  eventCheckoutModal.querySelector(".table-enquiry-box");

if (bookingBox) {
  const eyebrow = bookingBox.querySelector(".booking-eyebrow");
  const heading = bookingBox.querySelector("h2");
  const subtitle = bookingBox.querySelector(".table-enquiry-subtitle");
  const summary = bookingBox.querySelector(".reservation-reference-card");
  const note = bookingBox.querySelector(".table-enquiry-note");

  if (eyebrow) eyebrow.style.display = "none";
  if (heading) heading.style.display = "none";
  if (subtitle) subtitle.style.display = "none";
  if (summary) summary.style.display = "none";
  if (note) note.style.display = "none";
}
// Hide payment feedback
eventCheckoutFeedback.style.display = "none";

// Hide the ticket selection summary
const ticketSummary =
  eventCheckoutModal.querySelector(".reservation-reference-card");

if (ticketSummary) {
  ticketSummary.style.display = "none";
}

// Hide the payment instruction
const checkoutSubtitle =
  eventCheckoutModal.querySelector(".table-enquiry-subtitle");

if (checkoutSubtitle) {
  checkoutSubtitle.style.display = "none";
}

paymentFinished = true;
break;
          }

          if (statusResult.status === "failed") {

            eventCheckoutFeedback.textContent =
              "Payment failed. No tickets have been issued. You may try again.";

            paymentFinished = true;
            break;
          }

          eventCheckoutFeedback.textContent =
            "Payment is still pending. Please complete the M-Pesa prompt and wait for confirmation.";

        } catch (statusError) {

          if (
            statusError.message.includes(
              "Payment is verified"
            )
          ) {
            throw statusError;
          }

          // Retry temporary network errors.
        }
      }

      if (!paymentFinished) {
        eventCheckoutFeedback.textContent =
          "Payment is still being verified. No tickets have been displayed. Please do not pay again while this booking is pending.";
      }

    } catch (error) {

      eventCheckoutFeedback.textContent =
        error.message ||
        "Ticket checkout failed. Please try again.";

    } 
   finally {
  if (eventCheckoutPay.style.display !== "none") {
    eventCheckoutPay.disabled = false;
    eventCheckoutPay.textContent = "PAY WITH M-PESA";
  }
}

  });

}

/* ============== END EVENT TICKET CHECKOUT ============== */
// PREMIUM WEBSITE LOADER
(() => {
  const loader = document.getElementById('siteLoader');
  if (!loader) return;

  let dismissed = false;

  const hideLoader = () => {
    if (dismissed) return;

    dismissed = true;
    loader.classList.add('loader-hidden');

    window.setTimeout(() => loader.remove(), 700);
  };

  // Safety fallback: never leave visitors stuck on the loader.
  window.setTimeout(hideLoader, 5000);

  const waitForHero = () => {
    const hero = new Image();
    hero.src = 'images-optimized/hero.webp';

    if (hero.complete) {
      hideLoader();
    } else {
      hero.onload = hideLoader;
      hero.onerror = hideLoader;
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', waitForHero, {
      once: true
    });
  } else {
    waitForHero();
  }
})();
/* =========================================
   CONTACT FORM - FORMSPREE AJAX SUBMISSION
   ========================================= */

(() => {

  const contactForm = document.getElementById("contactForm");

  if (!contactForm) return;

  const contactFeedback =
    document.getElementById("contactFormFeedback");

  const contactSubmitButton =
    contactForm.querySelector('button[type="submit"]');

  if (!contactSubmitButton || !contactFeedback) return;

  const originalButtonHTML = contactSubmitButton.innerHTML;

  contactForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!contactForm.reportValidity()) return;

    contactSubmitButton.disabled = true;
    contactSubmitButton.textContent = "SENDING MESSAGE...";

    contactFeedback.textContent = "Please wait while we send your message.";

    try {

      const response = await fetch(contactForm.action, {
        method: "POST",
        body: new FormData(contactForm),
        headers: {
          "Accept": "application/json"
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.errors?.map(error => error.message).join(", ") ||
          "Your message could not be sent. Please try again."
        );
      }

      contactFeedback.textContent =
        "✓ Your message has been sent successfully! Thank you for contacting Maasai People's Choice Awards.";

      contactFeedback.style.color = "#28c76f";

      contactForm.reset();

    } catch (error) {

      console.error("Contact form error:", error);

      contactFeedback.textContent =
        "Sorry, we could not send your message. Please check your internet connection and try again.";

      contactFeedback.style.color = "#ff6b6b";

    } finally {

      contactSubmitButton.disabled = false;
      contactSubmitButton.innerHTML = originalButtonHTML;

    }

  });

})();
