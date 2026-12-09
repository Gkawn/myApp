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
  let airUrl = "https://air-quality-api.open-meteo.com/v1/air-quality";
  let days = ["일", "월", "화", "수", "목", "금", "토"];
  let refreshTime = 10 * 60 * 1000; //1000ms = 1초
  
  let currentCity = null;
  let swiper = null;
  let chart = null;
  let refreshTimer = null;
  let requestCount = 0;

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

  function pmGrade(value, type) {
    if (value === null || value === undefined) {
      return { text: "정보 없음", cls: "grade-none" };
    }

    let good = 15;
    let normal = 35;
    let bad = 75;
    if (type === "pm10") {
      good = 30;
      normal = 80;
      bad = 150;
    }

    if (value <= good) {
      return { text: "좋음", cls: "grade-good" };
    } else if (value <= normal) {
      return { text: "보통", cls: "grade-normal" };
    } else if (value <= bad) {
      return { text: "나쁨", cls: "grade-bad" };
    } else {
      return { text: "매우 나쁨", cls: "grade-worse" };
    }
  }

    let chart_config = {
    type: "line",
    data: {
      labels: [],
      datasets: [
        {
          label: "최고기온 (°C)",
          data: [],
          borderColor: "#dc2626",
          tension: 0.35,
        },
        {
          label: "최저기온 (°C)",
          data: [],
          borderColor: "#2563eb",
          tension: 0.35,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
    },
  };

  function updateChartData(labels, maxList, minList) {
    chart_config.data.labels = labels;
    chart_config.data.datasets[0].data = maxList;
    chart_config.data.datasets[1].data = minList;

    if (chart === null) {
      const ctx = document.getElementById("temp-chart");
      chart = new Chart(ctx, chart_config);
    } else {
      chart.update();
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

    if ($("#dashboard").is(":visible")) {
      $("#dashboard").stop(true).fadeTo(150, 0.3);
    }

    loadWeather(true);
  });

  async function loadWeather(isCityChange) {
    clearTimeout(refreshTimer);
    requestCount++;
    let myCount = requestCount;

    let weather = null;
    let air = null;

    try { //날씨 데이터 요청
      const response = await axios.get(weatherUrl, {
        params: {
          latitude: currentCity.lat,
          longitude: currentCity.lon,
          current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
          daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
          timezone: "Asia/Seoul",
          forecast_days: 7,
        },
      });
      weather = response.data;
    } catch (error) {
      if (myCount !== requestCount) return;
      console.error("통신 실패 이유:", error.message);
      showWeatherError(isCityChange);
      startRefreshTimer();
      return;
    }

    if (myCount !== requestCount) return;

    try { //미세먼지 데이터 요청
      const response = await axios.get(airUrl, {
        params: {
          latitude: currentCity.lat,
          longitude: currentCity.lon,
          current: "pm10,pm2_5",
          timezone: "Asia/Seoul",
        },
      });
      air = response.data;
    } catch (error) {
      console.error("대기질 통신 실패 이유:", error.message);
    }

    if (myCount !== requestCount) return;

    showWeather(weather, air, isCityChange);
    if (air === null) {
      showStatus("대기질 정보를 불러오지 못했습니다.", true);
    } else {
      showStatus("", false);
    }
    startRefreshTimer();
  }

  function showWeatherError(isCityChange) {
    if (!isCityChange && $("#dashboard").is(":visible")) {
      showStatus("자동 갱신에 실패했습니다. 이전 데이터를 보여 주고 있습니다.", true);
    } else {
      showStatus("날씨 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.", true);
      $("#dashboard").stop(true).fadeOut(200); 
    }
  }

  function startRefreshTimer() {
    refreshTimer = setTimeout(function () {
      loadWeather(false);
    }, refreshTime);
  }

function showWeather(weather, air, isCityChange) {
    let cur = weather.current;
    let info = weatherInfo(cur.weather_code);

    
    if (!$("#dashboard").is(":visible")) {
      $("#dashboard").css({ display: "flex", opacity: 0 });
    }
 
    $("body").removeClass().addClass(info.theme);
    
    $("#current-city").text("· " + currentCity.name);
    $("#current-icon").text(info.icon);
    $("#current-temp").text(Math.round(cur.temperature_2m) + "°C");
    $("#current-desc").text(info.text);
    $("#current-feels").text(Math.round(cur.apparent_temperature) + "°C");
    $("#current-humidity").text(cur.relative_humidity_2m + "%");
    $("#current-wind").text(cur.wind_speed_10m + " km/h");

    showAir(air);
    showForecast(weather.daily, isCityChange);
    showChart(weather.daily);

    $("#last-updated").text("마지막 갱신 " + nowTime() + " (10분마다 자동 갱신)");

    $("#dashboard").stop(true).fadeTo(400, 1);
  }

  function showAir(air) {
    let pm10 = null;
    let pm25 = null;
    if (air !== null) {
      pm10 = air.current.pm10;
      pm25 = air.current.pm2_5;
    }

    let grade10 = pmGrade(pm10, "pm10");
    let grade25 = pmGrade(pm25, "pm25");

    if (pm10 === null) {
      $("#pm10-value").text("-");
    } else {
      $("#pm10-value").text(Math.round(pm10) + " ㎍/㎥");
    }
    if (pm25 === null) {
      $("#pm25-value").text("-");
    } else {
      $("#pm25-value").text(Math.round(pm25) + " ㎍/㎥");
    }

    $("#pm10-grade").text(grade10.text).removeClass().addClass("badge " + grade10.cls);
    $("#pm25-grade").text(grade25.text).removeClass().addClass("badge " + grade25.cls);
  }

  function showForecast(daily, isCityChange) {
    let html = "";

    for (let i = 0; i < daily.time.length; i++) {
      let d = new Date(daily.time[i] + "T00:00:00");
      let info = weatherInfo(daily.weather_code[i]);

      let dayName = days[d.getDay()];
      if (i === 0) {
        dayName = "오늘";
      }

      let rainText = "-";
      if (daily.precipitation_probability_max[i] !== null) {
        rainText = daily.precipitation_probability_max[i] + "%";
      }

      html += '<div class="swiper-slide forecast-item">';
      html += '<p class="day">' + dayName + "</p>";
      html += '<p class="date">' + (d.getMonth() + 1) + "/" + d.getDate() + "</p>";
      html += '<p class="icon">' + info.icon + "</p>";
      html += '<p class="temps"><span class="max">' + Math.round(daily.temperature_2m_max[i]) + "°</span> / ";
      html += '<span class="min">' + Math.round(daily.temperature_2m_min[i]) + "°</span></p>";
      html += '<p class="rain">💧 ' + rainText + "</p>";
      html += "</div>";
    }

    $("#forecast-list").html(html);

    if (swiper === null) {
      swiper = new Swiper(".forecastSwiper", {
        navigation: {
          nextEl: ".swiper-button-next",
          prevEl: ".swiper-button-prev",
        },
        
        breakpoints: {
          0: { slidesPerView: 3, spaceBetween: 8 },
          480: { slidesPerView: 4, spaceBetween: 8 },
          720: { slidesPerView: 7, spaceBetween: 8 },
        },
      });
    } else {
      swiper.update();
      if (isCityChange) {
        swiper.slideTo(0, 0);
      }
    }
  }

    function showChart(daily) {
    let labels = [];
    for (let i = 0; i < daily.time.length; i++) {
      let d = new Date(daily.time[i] + "T00:00:00");
      if (i === 0) {
        labels.push("오늘");
      } else {
        labels.push(d.getMonth() + 1 + "/" + d.getDate() + "(" + days[d.getDay()] + ")");
      }
    }
    updateChartData(labels, daily.temperature_2m_max, daily.temperature_2m_min);
  }

  function showStatus(message, isError) {
    $("#status").toggleClass("error", isError).text(message);
  }

  function nowTime() {
    let now = new Date();
    let hours = String(now.getHours()).padStart(2, "0");
    let minutes = String(now.getMinutes()).padStart(2, "0");
    let seconds = String(now.getSeconds()).padStart(2, "0");
    return hours + ":" + minutes + ":" + seconds;
  }

  $(".city-btn").first().trigger("click");
});