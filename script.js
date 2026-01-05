// ----------------------
// GET VIDEO AND CANVAS ELEMENTS
// ----------------------
const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

canvas.width = 640;
canvas.height = 480;

// ----------------------
// CAMERA START
// ----------------------
async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false
    });
    video.srcObject = stream;
    await video.play();
  } catch (error) {
    alert("Camera Access Denied!");
    console.log(error);
  }
}

// ----------------------
// HANDPOSE MODEL SETUP
// ----------------------
let model;
let predictions = [];

async function loadHandModel() {
  model = await handpose.load();
  console.log("Hand Model Loaded!");
  detectHands();
}

// ----------------------
// HAND DETECTION LOOP
// ----------------------
async function detectHands() {
  if (model && video.readyState === 4) {
    predictions = await model.estimateHands(video);
  }
  setTimeout(detectHands, 50);
}

// ----------------------
// FRUITS SETUP
// ----------------------
let fruits = [];

// Helper to generate random colors
function getRandomColor() {
  const colors = ["red", "orange", "yellow", "green", "purple", "pink"];
  return colors[Math.floor(Math.random() * colors.length)];
}

function spawnFruit() {
    const fruit = {
        x: Math.random() * (canvas.width - 50) + 25,
        y: canvas.height + 20,
        radius: 25,
        speed: Math.random() * 3 + 2,
        color: getRandomColor(),
        sliced: false,
        split: false,
        halves: []
    };
    fruits.push(fruit);
}

setInterval(spawnFruit, 1500);

// ----------------------
// DRAW LOOP
// ----------------------
function drawVideo() {
  // Draw webcam
  ctx.save();
  ctx.scale(-1, 1);
  ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
  ctx.restore();

  // ----------------------
  // INDEX FINGER TRACKING
  // ----------------------
  let fingerX = null;
  let fingerY = null;

  predictions.forEach(hand => {
    const [x, y] = hand.landmarks[8]; // index fingertip
    fingerX = canvas.width - x;

    ctx.fillStyle = "lime";
    ctx.beginPath();
    ctx.arc(fingerX, y, 10, 0, Math.PI * 2);
    ctx.fill();
    fingerY = y;
  });

  // ----------------------
  // UPDATE AND DRAW FRUITS
  // ----------------------
  fruits.forEach((fruit, index) => {
      fruit.y -= fruit.speed;

      // Check collision with finger
      if (fingerX !== null && fingerY !== null && !fruit.sliced) {
        const dx = fruit.x - fingerX;
        const dy = fruit.y - fingerY;
        const distance = Math.sqrt(dx*dx + dy*dy);

        if (distance < fruit.radius + 10) {
            fruit.sliced = true;
            fruit.split = true;

            // Play slice sound here (inside collision triggers it)
            const sliceSound = new Audio("slice.mp3");
            sliceSound.play();

            // create two halves
            fruit.halves.push({
              x: fruit.x - 10,
              y: fruit.y,
              vx: -2,
              vy: -2,
              color: getRandomColor()
            });
            fruit.halves.push({
              x: fruit.x + 10,
              y: fruit.y,
              vx: 2,
              vy: -2,
              color: getRandomColor()
            });
        }
      }

      // Draw whole fruit if not sliced
      if (!fruit.sliced) {
        ctx.fillStyle = fruit.color;
        ctx.beginPath();
        ctx.arc(fruit.x, fruit.y, fruit.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw and update halves
      fruit.halves.forEach((half, i) => {
        half.x += half.vx;
        half.y += half.vy;
        half.vy += 0.1; // gravity

        ctx.fillStyle = half.color;
        ctx.beginPath();
        ctx.arc(half.x, half.y, fruit.radius / 2, 0, Math.PI * 2);
        ctx.fill();

        // Remove half if off screen
        if (half.y - fruit.radius/2 > canvas.height) {
          fruit.halves.splice(i, 1);
        }
      });

      // Remove original fruit if off-screen and halves empty
      if (fruit.y + fruit.radius < 0 && fruit.halves.length === 0) {
          fruits.splice(index, 1);
      }
  });

  requestAnimationFrame(drawVideo);
}

// ----------------------
// START EVERYTHING
// ----------------------
startCamera();
video.addEventListener("loadeddata", () => {
  drawVideo();
});
loadHandModel();
