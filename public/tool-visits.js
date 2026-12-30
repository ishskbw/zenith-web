// 무료 도구의 방문 수. 도구를 열 때마다 1씩 올리고 화면에 보여 준다. 같은 사람의 반복 방문도 센다.
// 쓰는 법: </body> 앞에 <script src="/tool-visits.js" data-tool="이름" defer></script>
// 새 도구를 추가하면 Firestore 규칙의 toolVisits 이름 목록에도 넣어야 한다. 도구에 입력한 내용은 보내지 않는다.
(function () {
  var tool = document.currentScript.dataset.tool;
  var docs = "projects/zenith-web-e048f/databases/(default)/documents";
  var api = "https://firestore.googleapis.com/v1/" + docs;
  var json = function (r) { return r.ok ? r.json() : Promise.reject(r.status); };
  // 미리보기 주소에서는 세지 않고 숫자만 읽는다
  var live = location.hostname === "www.ipzenith.com";
  var visits = live
    ? fetch(api + ":commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ writes: [{ transform: {
          document: docs + "/toolVisits/" + tool,
          fieldTransforms: [{ fieldPath: "visits", increment: { integerValue: "1" } }],
        } }] }),
      }).then(json).then(function (d) { return d.writeResults[0].transformResults[0].integerValue; })
    : fetch(api + "/toolVisits/" + tool).then(json).then(function (d) { return d.fields.visits.integerValue; });
  visits.then(function (n) {
    var text = "방문 " + Number(n).toLocaleString("ko-KR") + "회";
    // PC에서 footer가 보이지 않는 도구(PCT 도면 변환기)는 제목 아래 설명 줄에 이어 붙인다
    var slot = document.getElementById("visits");
    if (slot) { slot.textContent = " · " + text; return; }
    slot = document.createElement("div");
    slot.id = "visits";
    slot.style.marginTop = "6px";
    slot.textContent = text;
    document.querySelector("footer").appendChild(slot);
  }).catch(function () {}); // 세지 못해도 도구는 그대로 쓸 수 있다
})();
