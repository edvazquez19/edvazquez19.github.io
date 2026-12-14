// Small touches for the home page.
document.querySelectorAll(".year").forEach((el) => { el.textContent = new Date().getFullYear() })

// Draw the little chessboard in the "Play Ed" band.
document.querySelectorAll("[data-miniboard]").forEach((el) => {
  for (let i = 0; i < 64; i++) el.appendChild(document.createElement("span"))
})
