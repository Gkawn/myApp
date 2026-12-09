$(document).ready(function () {
  let cities = [
    { name: "서울", lat: 37.5665, lon: 126.978 },
    { name: "부산", lat: 35.1796, lon: 129.0756 },
    { name: "대구", lat: 35.8714, lon: 128.6014 },
    { name: "인천", lat: 37.4563, lon: 126.7052 },
    { name: "광주", lat: 35.1595, lon: 126.8526 },
    { name: "대전", lat: 36.3504, lon: 127.3845 },
    { name: "울산", lat: 35.5384, lon: 129.3114 },
    { name: "세종", lat: 36.48, lon: 127.289 },
    { name: "수원", lat: 37.2636, lon: 127.0286 },
    { name: "제주", lat: 33.4996, lon: 126.5312 },
  ];

  let currentCity = null;

  for (let i = 0; i < cities.length; i++) {
    $("#city-list").append('<button type="button" class="city-btn" data-index="' + i + '">' + cities[i].name + "</button>");
  }


  $("#city-list").on("click", ".city-btn", function () {
    let index = $(this).data("index");

    $(".city-btn").removeClass("active");
    $(this).addClass("active");

    currentCity = cities[index];
    showStatus(currentCity.name + "을(를) 선택했습니다.", false);
  });

  function showStatus(message, isError) {
    $("#status").toggleClass("error", isError).text(message);
  }

  $(".city-btn").first().trigger("click");
});