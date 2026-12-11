// ここにチャットの処理を書こう
// Firestore を使うための関数を読み込む
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
  onSnapshot, // 🔽 追加
  query, // 🔽 追加
  orderBy, // 🔽 追加
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Google ログインを使うための関数を読み込む
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const auth = getAuth();

// ログインボタン
$("#login").on("click", function () {
  signInWithPopup(auth, new GoogleAuthProvider());
});

// ログアウトボタン
$("#logout").on("click", function () {
  signOut(auth);
});

// ログイン状態が変わったとき
onAuthStateChanged(auth, function (user) {
  if (user) {
    $("#user").text(`${user.displayName} さん`);
    $("#name").val(user.displayName);
    $("#login").hide();
    $("#logout").show();
  } else {
    $("#user").text("");
    $("#name").val("");
    $("#login").show();
    $("#logout").hide();
  }
  showMyKanji();
  showMyRecords();
  showDaily();
});

// データベースとやりとりするための db
const db = getFirestore();

// 入力された name と text を Firestore に送る関数
function sendMessage() {
  const postData = {
    name: $("#name").val(),
    content: $("#content").val(),
    time: serverTimestamp(),
    uid: auth.currentUser ? auth.currentUser.uid : "",
  };
  addDoc(collection(db, "kanji_logs"), postData);
  $("#content").val("");
}

// send ボタンをクリックしたとき
$("#send").on("click", function () {
  sendMessage();
});

// Firestore のデータを入れると、「配列の中にオブジェクト」が出てくる関数
function chatDocuments(docs) {
  const messages = [];
  for (let i = 0; i < docs.length; i++) {
    const data = docs[i].data();
      messages.push({
       name: data.name,
       content: data.content,
       minutes: data.minutes,
       note: data.note,
       time: data.time,
        uid: data.uid,
      });
  }
  return messages;
}

// メッセージの配列を入れると、<li> タグの配列が出てくる関数
function chatElements(messages) {
  const elements = [];
  for (let i = 0; i < messages.length; i++) {
    elements.push(`
      <li>
        <p class="info">${messages[i].name}（${formatTime(messages[i].time)}）</p>
        <p>${messages[i].content}</p>
      </li>
    `);
  }
  return elements;
}

// 記録の配列を入れると、学習時間の合計（分）が出てくる関数
function totalMinutes(messages) {
  let total = 0;
  for (let i = 0; i < messages.length; i++) {
    total = total + messages[i].minutes;
  }
  return total;
}

// 最新の記録を入れておく箱
let latestMessages = [];

// 自分が覚えた漢字と回数を表示する関数
function showMyKanji() {
  const user = auth.currentUser;
  if (!user) {
    $("#my-kanji").html("<li>ログインすると表示されます</li>");
    return;
  }
  const counts = {};
  for (let i = 0; i < latestMessages.length; i++) {
    const m = latestMessages[i];
    if (m.uid === user.uid && m.content.startsWith("漢字「")) {
      const kanji = m.content.slice(3, 4);
      if (counts[kanji]) {
        counts[kanji] = counts[kanji] + 1;
      } else {
        counts[kanji] = 1;
      }
    }
  }
  const items = [];
  for (const kanji in counts) {
    items.push(`<li>${kanji}（${counts[kanji]}回）</li>`);
  }
  $("#my-kanji").html(items);
}

// 自分の記録だけを表示する関数
function showMyRecords() {
  const user = auth.currentUser;
  if (!user) {
    $("#output").html("<li>ログインすると、あなたの記録が表示されます</li>");
    $("#count").text(0);
    return;
  }
  const myMessages = [];
  for (let i = 0; i < latestMessages.length; i++) {
    if (latestMessages[i].uid === user.uid) {
      myMessages.push(latestMessages[i]);
    }
  }
  $("#output").html(chatElements(myMessages));
  $("#count").text(myMessages.length);
}

// 日付ごとに、練習した漢字の数を表示する関数
function showDaily() {
  const user = auth.currentUser;
  if (!user) {
    $("#daily").html("");
    return;
  }
  const days = {};
  for (let i = 0; i < latestMessages.length; i++) {
    const m = latestMessages[i];
    if (m.uid === user.uid && m.time && m.content.startsWith("漢字「")) {
      const day = formatTime(m.time).slice(0, 10);
      if (days[day]) {
        days[day] = days[day] + 1;
      } else {
        days[day] = 1;
      }
    }
  }
  const items = [];
  for (const day in days) {
    items.push(`<li>${day}：${days[day]}個</li>`);
  }
  $("#daily").html(items);
}

// 🔽 追加：time の新しい順に並べて取得する
const q = query(collection(db, "kanji_logs"), orderBy("time", "desc"));

onSnapshot(q, function (querySnapshot) {
  // ① 届いたデータを「配列の中にオブジェクト」の形にする
  const messages = chatDocuments(querySnapshot.docs);

  // ② 最新の記録を箱に入れて、自分の分だけ表示する
  latestMessages = messages;
  showMyRecords();
  showMyKanji();
  showDaily();
});

