$("#next").on("click", function () {
  const url = "https://kanjiapi.dev/v1/kanji/jlpt-5";
  axios
    .get(url)
    .then(function (response) {
      const list = response.data;
      const index = Math.floor(Math.random() * list.length);
      const kanji = list[index];
      $("#kanji").text(kanji);

      // ここから2つ目の API
      const detailUrl = `https://kanjiapi.dev/v1/kanji/${kanji}`;
      axios.get(detailUrl).then(function (response2) {
        const data = response2.data;

        // 🔽 練習：ここを埋めよう
        const on = data.on_readings.join("、");
        const kun = data.kun_readings.join("、");
        const meaning = data.meanings.join(", ");
        const strokes = data.stroke_count;

        $("#detail").html(`
          <p>音読み：${on}</p>
          <p>訓読み：${kun}</p>
          <p>意味：${meaning}</p>
          <p>画数：${strokes}</p>
        `);
      });
    })
    .catch(function (error) {
      console.log(error);
    });
});

$("#learned").on("click", function () {
  const kanji = $("#kanji").text();
  $("#content").val(`漢字「${kanji}」を覚えた`);
});