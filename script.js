let players = [];
let scores = {};
let currentPlayerIndex = 0;
let deck = [];
let currentCard = null;
let penalties = 0;
let hasJustLost = false;
let currentGame = '';

// Variables Pyramide
let currentPyramidRow = 5; 
let currentCardInRow = 0;
let pyramidData = [];

function createFairDeck() {
    const suits = ['♥', '♦', '♣', '♠'];
    const values = [2,3,4,5,6,7,8,9,10,11,12,13,14];
    let tempDeck = [];
    suits.forEach(s => values.forEach(v => {
        tempDeck.push({ suit: s, rank: v, color: (s==='♥'||s==='♦') ? 'red' : 'black' });
    }));
    
    let shuffled = [];
    let redStreak = 0;
    let blackStreak = 0;

    while (tempDeck.length > 0) {
        tempDeck.sort(() => Math.random() - 0.5);
        let index = 0;
        let card = tempDeck[index];

        if (redStreak >= 3) {
            let blackIndex = tempDeck.findIndex(c => c.color === 'black');
            if (blackIndex !== -1) index = blackIndex;
        } else if (blackStreak >= 3) {
            let redIndex = tempDeck.findIndex(c => c.color === 'red');
            if (redIndex !== -1) index = redIndex;
        }

        card = tempDeck.splice(index, 1)[0];
        shuffled.push(card);

        if (card.color === 'red') { redStreak++; blackStreak = 0; }
        else { blackStreak++; redStreak = 0; }
    }
    return shuffled;
}

function addPlayer() {
    const input = document.getElementById('player-input');
    if(input.value.trim()) {
        const name = input.value.trim();
        players.push(name);
        scores[name] = 0;
        document.getElementById('player-list').innerHTML += `<span class="chip">${name}</span>`;
        input.value = "";
        document.getElementById('menu-jeux').style.display = "block";
    }
}

function initGameUI() {
    deck = createFairDeck();
    penalties = 0;
    hasJustLost = false;
    document.getElementById('setup-screen').style.display = "none";
    document.getElementById('game-screen').style.display = "block";
    document.getElementById('btn-back').style.display = 'block';
    updateUI();
}

function backToMenu() {
    document.getElementById('setup-screen').style.display = "flex";
    document.getElementById('game-screen').style.display = "none";
    document.getElementById('btn-back').style.display = 'none';
}

function updateUI() {
    let points = (currentGame === 'pyramid') ? (6 - currentPyramidRow) : penalties;
    
    document.getElementById('penalties-display').innerText = hasJustLost ? "BOIS !" : (currentGame === 'pyramid' ? "POINTS : " + points : points);
    document.getElementById('penalties-display').className = hasJustLost ? "penalty-counter lost" : "penalty-counter";
    document.getElementById('container').className = hasJustLost ? "game-container flash-red" : "game-container";
    
    let scoreHTML = "";
    players.forEach((p, i) => {
        scoreHTML += `<div class="score-line ${i === currentPlayerIndex ? 'active-p' : ''}">
            <span>${p}</span> : <strong>${scores[p]}</strong>
        </div>`;
    });
    document.getElementById('score-content').innerHTML = scoreHTML;
}

// --- LOGIQUE BUS ---
function startBus() {
    currentGame = 'bus';
    initGameUI();
    document.getElementById('bus-area').style.display = 'block';
    document.getElementById('pyramid-area').style.display = 'none';
    document.getElementById('pyramid-controls').style.display = 'none';
    document.getElementById('card-display').innerHTML = "";
    document.getElementById('game-message').innerText = "C'est au tour de " + players[currentPlayerIndex];
}

function handleBusAction(type, val) {
    if (hasJustLost) { 
        hasJustLost = false; 
        penalties = 0; 
    }

    const card = deck.pop();
    displayCard(card);
    
    let win = (type === 'color') ? (card.color === val) : (currentCard && (val === 'up' ? card.rank > currentCard.rank : card.rank < currentCard.rank));
    
    if (win) { 
        penalties++; 
        // GAGNÉ : On passe au joueur suivant
        currentPlayerIndex = (currentPlayerIndex + 1) % players.length; 
        document.getElementById('game-message').innerText = "Gagné ! Au tour de " + players[currentPlayerIndex];
    } else { 
        scores[players[currentPlayerIndex]] += (penalties + 1); 
        hasJustLost = true; 
        // PERDU : Le joueur reste et doit REJOUER jusqu'à gagner
        document.getElementById('game-message').innerText = players[currentPlayerIndex] + " boit et RESTE dans le bus !";
    }
    currentCard = card;
    updateUI();
}

function handleViolet() {
    if (hasJustLost) { 
        hasJustLost = false; 
        penalties = 0; 
    }

    const c1 = deck.pop(); 
    const c2 = deck.pop();
    displayCard(c1);
    document.getElementById('game-message').innerText = "Attente du violet...";
    
    // Délai de 1 seconde pour la 2ème carte
    setTimeout(() => {
        displayCard(c1, c2);
        if (c1.color !== c2.color) { 
            penalties += 2; 
            currentPlayerIndex = (currentPlayerIndex + 1) % players.length; 
            document.getElementById('game-message').innerText = "VIOLET ! Au tour de " + players[currentPlayerIndex];
        } else { 
            scores[players[currentPlayerIndex]] += (penalties + 2); 
            hasJustLost = true; 
            // Même ici, il reste dans le bus
            document.getElementById('game-message').innerText = "ÉCHEC ! " + players[currentPlayerIndex] + " reste dans le bus !";
        }
        currentCard = c2; 
        updateUI();
    }, 1000); 
}

function displayCard(c1, c2 = null) {
    const format = (c) => `<div class="card flipped" style="animation: deal 0.4s ease-out;"><div class="card-inner"><div class="card-front ${c.color}"><div class="card-value">${c.rank > 10 ? ['J','Q','K','A'][c.rank-11] : c.rank}</div><div>${c.suit}</div></div></div></div>`;
    document.getElementById('card-display').innerHTML = format(c1) + (c2 ? format(c2) : "");
}

// --- LOGIQUE PYRAMIDE ---
function startPyramid() {
    currentGame = 'pyramid';
    currentPyramidRow = 5;
    currentCardInRow = 0;
    pyramidData = [];
    initGameUI();
    
    document.getElementById('bus-area').style.display = 'none';
    document.getElementById('pyramid-area').style.display = 'flex';
    document.getElementById('pyramid-controls').style.display = 'flex';
    
    const pyrArea = document.getElementById('pyramid-area');
    pyrArea.innerHTML = '';
    
    for(let i=1; i<=5; i++) {
        let rowData = [];
        let rowEl = document.createElement('div');
        rowEl.className = 'pyramid-row';
        rowEl.id = 'row-' + i;
        for(let j=0; j<i; j++) {
            const card = deck.pop();
            rowData.push(card);
            let pts = 6 - i;
            rowEl.innerHTML += `<div class="card" id="card-${i}-${j}"><div class="card-inner"><div class="card-back">${pts}</div><div class="card-front ${card.color}"><div class="card-value">${card.rank > 10 ? ['J','Q','K','A'][card.rank-11] : card.rank}</div><div>${card.suit}</div></div></div></div>`;
        }
        pyramidData[i] = rowData;
        pyrArea.appendChild(rowEl);
    }
    highlightCurrentCard();
}

function highlightCurrentCard() {
    document.querySelectorAll('.card').forEach(c => c.classList.remove('playable-card'));
    const target = document.getElementById(`card-${currentPyramidRow}-${currentCardInRow}`);
    if(target) target.classList.add('playable-card');
}

function submitPyramidGuess(guess) {
    if (hasJustLost) { 
        hasJustLost = false; 
    }
    
    const card = pyramidData[currentPyramidRow][currentCardInRow];
    const element = document.getElementById(`card-${currentPyramidRow}-${currentCardInRow}`);
    const currentPoints = 6 - currentPyramidRow;
    
    element.classList.add('flipped');

    if (card.color !== guess) {
        scores[players[currentPlayerIndex]] += currentPoints;
        hasJustLost = true;
    }

    currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
    
    currentCardInRow++;
    if (currentCardInRow >= currentPyramidRow) {
        currentCardInRow = 0;
        currentPyramidRow--;
    }

    if (currentPyramidRow < 1) {
        document.getElementById('pyramid-controls').style.display = 'none';
        document.getElementById('game-message').innerText = "FIN DE LA PYRAMIDE !";
    } else {
        highlightCurrentCard();
    }
    updateUI();
}