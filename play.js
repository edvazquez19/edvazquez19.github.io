// Play Ed: chess against Stockfish held to 2100.
// To change the engine's strength, change ELO below (Stockfish allows 1320 to 3190).
const ELO = 2100
const THINK_MS = 900 // how long the engine thinks per move, in milliseconds

import {Chess} from "../../vendor/chess.js/chess.js"
import {Chessboard, COLOR, INPUT_EVENT_TYPE, BORDER_TYPE} from "../../vendor/cm-chessboard/src/Chessboard.js"
import {Markers, MARKER_TYPE} from "../../vendor/cm-chessboard/src/extensions/markers/Markers.js"
import {PromotionDialog, PROMOTION_DIALOG_RESULT_TYPE} from "../../vendor/cm-chessboard/src/extensions/promotion-dialog/PromotionDialog.js"

// ---------- Ed's lines (edit these freely) ----------
const LINES = {
  startWhite: ["Your move. I've got all day. Well, until school pickup.", "You're white. Make it count.", "Go ahead. I'll wait."],
  startBlack: ["I'll go first. Dad privilege.", "I've got white. Let's see what you've got."],
  youCapture: ["Okay, I'll allow it.", "Hey, I needed that.", "Noted. Filing a claim."],
  edCaptures: ["Thank you.", "That one was underinsured.", "Should've read the fine print."],
  youCheck: ["Easy now.", "Bold. I like it."],
  edChecks: ["Check. Read the fine print.", "Check. Your coverage just lapsed."],
  takeback: ["Takebacks? Fine. This once.", "We'll call that a mulligan."],
  youWin: ["You beat me. Screenshot it, then email me. I want a rematch."],
  edWins: ["Checkmate. Claim denied.", "Checkmate. Good game, though."],
  draw: ["A draw. Everybody keeps their deductible.", "Draw. I'll take it."],
  resign: ["Smart. Knowing when to cut your losses is risk management."],
}
const pick = (list) => list[Math.floor(Math.random() * list.length)]

// ---------- elements ----------
const $ = (id) => document.getElementById(id)
const statusEl = $("status"), saysEl = $("says"), movesEl = $("moves")
const btnNew = $("new"), btnUndo = $("undo"), btnFlip = $("flip"), btnResign = $("resign")
const colorButtons = [...document.querySelectorAll(".seg button")]
document.querySelectorAll(".year").forEach((el) => el.textContent = new Date().getFullYear())

function setStatus(text, thinking = false) {
  statusEl.innerHTML = ""
  statusEl.append(text)
  if (thinking) {
    const d = document.createElement("span")
    d.className = "dots"
    statusEl.append(d)
  }
}
const say = (line) => { saysEl.textContent = line }

// ---------- engine ----------
class Engine {
  constructor(url) {
    this.pending = null
    this.stale = 0
    this.failed = false
    this.ready = new Promise((resolve, reject) => { this.resolveReady = resolve; this.rejectReady = reject })
    try {
      this.worker = new Worker(url)
    } catch (e) {
      this.fail(e)
      return
    }
    this.worker.onmessage = (e) => this.onLine(String(e.data))
    this.worker.onerror = (e) => this.fail(e)
    this.send("uci")
  }
  fail(e) {
    console.error("Engine failed to load", e)
    this.failed = true
    this.rejectReady(e)
  }
  send(cmd) { this.worker && this.worker.postMessage(cmd) }
  onLine(line) {
    if (line === "uciok") {
      this.send("setoption name UCI_LimitStrength value true")
      this.send("setoption name UCI_Elo value " + ELO)
      this.send("isready")
    } else if (line === "readyok") {
      this.resolveReady()
    } else if (line.startsWith("bestmove")) {
      if (this.stale > 0) { this.stale--; return }
      const resolve = this.pending
      this.pending = null
      if (resolve) resolve(line.split(" ")[1])
    }
  }
  async bestMove(fen) {
    await this.ready
    return new Promise((resolve) => {
      this.pending = resolve
      this.send("position fen " + fen)
      this.send("go movetime " + THINK_MS)
    })
  }
  stop() {
    if (this.pending) {
      this.pending = null
      this.stale++
      this.send("stop")
    }
  }
  newGame() {
    this.stop()
    this.send("ucinewgame")
    this.send("isready")
  }
}

const engine = new Engine(new URL("../../vendor/stockfish/stockfish-19-lite-single.js", import.meta.url))

// ---------- board ----------
const chess = new Chess()
const board = new Chessboard($("board"), {
  position: chess.fen(),
  assetsUrl: new URL("../../vendor/cm-chessboard/assets/", import.meta.url).href,
  style: {cssClass: "boardroom", borderType: BORDER_TYPE.none, showCoordinates: true, animationDuration: 220},
  extensions: [{class: Markers, props: {autoMarkers: MARKER_TYPE.frame}}, {class: PromotionDialog, props: {language: "en"}}],
})

let userColor = "w"
let chosenColor = "w"
let thinking = false
let over = false
let gameId = 0

const boardColor = (c) => (c === "w" ? COLOR.white : COLOR.black)

function markLastMove() {
  board.removeMarkers(MARKER_TYPE.square)
  board.removeMarkers(MARKER_TYPE.circleDanger)
  const history = chess.history({verbose: true})
  const last = history[history.length - 1]
  if (last) {
    board.addMarker(MARKER_TYPE.square, last.from)
    board.addMarker(MARKER_TYPE.square, last.to)
  }
  if (chess.inCheck()) {
    const kingSquare = findKing(chess.turn())
    if (kingSquare) board.addMarker(MARKER_TYPE.circleDanger, kingSquare)
  }
}
function findKing(color) {
  const rows = chess.board()
  for (const row of rows) for (const sq of row) if (sq && sq.type === "k" && sq.color === color) return sq.square
  return null
}

function renderMoves() {
  const history = chess.history()
  movesEl.innerHTML = ""
  if (!history.length) {
    movesEl.innerHTML = '<li class="empty">No moves yet.</li>'
    return
  }
  for (let i = 0; i < history.length; i += 2) {
    const li = document.createElement("li")
    li.innerHTML = `<span class="n">${i / 2 + 1}.</span><span>${history[i]}</span><span>${history[i + 1] || ""}</span>`
    movesEl.append(li)
  }
  movesEl.scrollTop = movesEl.scrollHeight
}

function updateButtons() {
  btnUndo.disabled = over || chess.history().length === 0 || (chess.history().length === 1 && userColor === "b" && !thinking)
  btnResign.disabled = over || chess.history().length === 0
}

function checkGameOver() {
  if (!chess.isGameOver()) return false
  over = true
  board.disableMoveInput()
  if (chess.isCheckmate()) {
    const loser = chess.turn()
    if (loser === userColor) { setStatus("Checkmate. Ed wins."); say(pick(LINES.edWins)) }
    else { setStatus("Checkmate. You win!"); say(pick(LINES.youWin)) }
  } else {
    let why = "Draw."
    if (chess.isStalemate()) why = "Stalemate. It's a draw."
    else if (chess.isThreefoldRepetition()) why = "Draw by repetition."
    else if (chess.isInsufficientMaterial()) why = "Draw. Not enough pieces left to mate."
    else if (chess.isDrawByFiftyMoves()) why = "Draw by the 50-move rule."
    setStatus(why)
    say(pick(LINES.draw))
  }
  updateButtons()
  return true
}

function afterMove(move, byUser) {
  renderMoves()
  markLastMove()
  if (checkGameOver()) return
  if (chess.inCheck()) say(pick(byUser ? LINES.youCheck : LINES.edChecks))
  else if (move.captured) say(pick(byUser ? LINES.youCapture : LINES.edCaptures))
}

function enableInput() {
  if (over) return
  if (board.isMoveInputEnabled()) board.disableMoveInput()
  board.enableMoveInput(inputHandler, boardColor(userColor))
  setStatus("Your move.")
  updateButtons()
}

function inputHandler(event) {
  if (event.type === INPUT_EVENT_TYPE.movingOverSquare) return
  if (event.type !== INPUT_EVENT_TYPE.moveInputFinished) event.chessboard.removeLegalMovesMarkers()

  if (event.type === INPUT_EVENT_TYPE.moveInputStarted) {
    const moves = chess.moves({square: event.squareFrom, verbose: true})
    event.chessboard.addLegalMovesMarkers(moves)
    return moves.length > 0
  }

  if (event.type === INPUT_EVENT_TYPE.validateMoveInput) {
    const legal = chess.moves({square: event.squareFrom, verbose: true}).filter((m) => m.to === event.squareTo)
    if (!legal.length) return false

    if (legal.some((m) => m.promotion)) {
      board.showPromotionDialog(event.squareTo, boardColor(userColor), (result) => {
        if (result && result.type === PROMOTION_DIALOG_RESULT_TYPE.pieceSelected) {
          const move = chess.move({from: event.squareFrom, to: event.squareTo, promotion: result.piece.charAt(1)})
          board.setPosition(chess.fen(), true)
          userMoved(move)
        } else {
          board.setPosition(chess.fen(), true)
        }
      })
      return true
    }

    const move = chess.move({from: event.squareFrom, to: event.squareTo})
    event.chessboard.state.moveInputProcess.then(() => {
      // setPosition catches castling and en passant
      board.setPosition(chess.fen(), true).then(() => userMoved(move))
    })
    return true
  }
}

function userMoved(move) {
  board.disableMoveInput()
  afterMove(move, true)
  if (!over) engineTurn()
}

async function engineTurn() {
  if (over) return
  const myGame = gameId
  const fen = chess.fen()
  thinking = true
  updateButtons()
  setStatus("Ed is thinking", true)
  const started = Date.now()
  let uci
  try {
    uci = await engine.bestMove(fen)
  } catch (e) {
    thinking = false
    setStatus("The engine didn't load. Try refreshing the page.")
    return
  }
  // a little human pacing
  const wait = Math.max(0, 450 - (Date.now() - started))
  await new Promise((r) => setTimeout(r, wait))
  if (myGame !== gameId || chess.fen() !== fen || !uci || uci === "(none)") return
  thinking = false
  let move
  try {
    move = chess.move({from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined})
  } catch (e) {
    console.error("Engine sent an illegal move", uci, e)
    return
  }
  await board.setPosition(chess.fen(), true)
  afterMove(move, false)
  if (!over) enableInput()
}

function newGame() {
  gameId++
  engine.newGame()
  board.disableMoveInput()
  chess.reset()
  over = false
  thinking = false
  userColor = chosenColor === "random" ? (Math.random() < 0.5 ? "w" : "b") : chosenColor
  board.setOrientation(boardColor(userColor))
  board.setPosition(chess.fen(), true)
  board.removeMarkers()
  renderMoves()
  updateButtons()
  if (userColor === "w") {
    say(pick(LINES.startWhite))
    enableInput()
  } else {
    say(pick(LINES.startBlack))
    engineTurn()
  }
}

// ---------- controls ----------
colorButtons.forEach((b) => b.addEventListener("click", () => {
  chosenColor = b.dataset.color
  colorButtons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)))
  newGame()
}))
btnNew.addEventListener("click", newGame)
btnFlip.addEventListener("click", () => {
  const next = board.getOrientation() === COLOR.white ? COLOR.black : COLOR.white
  board.setOrientation(next, true)
})
btnResign.addEventListener("click", () => {
  if (over) return
  engine.stop()
  gameId++
  over = true
  thinking = false
  board.disableMoveInput()
  setStatus("You resigned. Ed wins.")
  say(pick(LINES.resign))
  updateButtons()
})
btnUndo.addEventListener("click", () => {
  if (over) return
  if (thinking) {
    engine.stop()
    gameId++
    thinking = false
    chess.undo()
  } else {
    chess.undo()
    if (chess.turn() !== userColor) chess.undo()
  }
  board.setPosition(chess.fen(), true)
  renderMoves()
  markLastMove()
  say(pick(LINES.takeback))
  if (chess.turn() === userColor) enableInput()
  else engineTurn()
})

// ---------- start ----------
engine.ready.then(() => {
  newGame()
}).catch(() => {
  setStatus("The engine didn't load. Try refreshing the page.")
  say("Even engines have off days.")
})
