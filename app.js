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

  let weatherUrl = "https://api.open-meteo.com/v1/forecast";
  
  let currentCity = null;

  function weatherInfo(code) {
    if (code === 0) {
      return { icon: "☀️", text: "맑음", theme: "theme-clear" };
    } else if (code <= 2) {
      return { icon: "🌤️", text: "구름 조금", theme: "theme-clear" };
    } else if (code === 3) {
      return { icon: "☁️", text: "흐림", theme: "theme-cloudy" };
    } else if (code <= 48) {
      return { icon: "🌫️", text: "안개", theme: "theme-cloudy" };
    } else if (code <= 57) {
      return { icon: "🌦️", text: "이슬비", theme: "theme-rain" };
    } else if (code <= 67) {
      return { icon: "🌧️", text: "비", theme: "theme-rain" };
    } else if (code <= 77) {
      return { icon: "❄️", text: "눈", theme: "theme-snow" };
    } else if (code <= 82) {
      return { icon: "🌧️", text: "소나기", theme: "theme-rain" };
    } else if (code <= 86) {
      return { icon: "🌨️", text: "눈 소나기", theme: "theme-snow" };
    } else {
      return { icon: "⛈️", text: "뇌우", theme: "theme-storm" };
    }
  }
  
  for (let i = 0; i < cities.length; i++) {
    $("#city-list").append('<button type="button" class="city-btn" data-index="' + i + '">' + cities[i].name + "</button>");
  }


  $("#city-list").on("click", ".city-btn", function () {
    let index = $(this).data("index");

    $(".city-btn").removeClass("active");
    $(this).addClass("active");

    currentCity = cities[index];
    showStatus(currentCity.name + " 날씨를 불러오는 중입니다...", false);
    loadWeather();
  });

  async function loadWeather() {
    try {
      const response = await axios.get(weatherUrl, {
        params: {
          latitude: currentCity.lat,
          longitude: currentCity.lon,
          current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
          timezone: "Asia/Seoul",
        },
      });
      showWeather(response.data);
      showStatus("", false);
    } catch (error) {
      console.error("통신 실패 이유:", error.message);
      showStatus("날씨 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.", true);
      $("#dashboard").hide();
    }
  }

  function showWeather(weather) {
    let cur = weather.current;
    let info = weatherInfo(cur.weather_code);

    $("body").removeClass().addClass(info.theme);

    $("#current-city").text("· " + currentCity.name);
    $("#current-icon").text(info.icon);
    $("#current-temp").text(Math.round(cur.temperature_2m) + "°C");
    $("#current-desc").text(info.text);
    $("#current-feels").text(Math.round(cur.apparent_temperature) + "°C");
    $("#current-humidity").text(cur.relative_humidity_2m + "%");
    $("#current-wind").text(cur.wind_speed_10m + " km/h");

    $("#dashboard").show();
  }

  function showStatus(message, isError) {
    $("#status").toggleClass("error", isError).text(message);
  }

  $(".city-btn").first().trigger("click");
});