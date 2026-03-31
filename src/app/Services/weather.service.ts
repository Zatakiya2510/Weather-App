import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { LocationDetails } from '../Models/LocationDetails';
import { WeatherDetails } from '../Models/WeatherDetails';
import { TemperatureData } from '../Models/TemperatureData';
import { TodayData } from '../Models/TodayData';
import { WeekData } from '../Models/WeekData';
import { TodaysHighlight } from '../Models/TodaysHighlight';
import { Observable } from 'rxjs';
import { EnvironmentalVariables } from '../Environment/EnvironmentVariables';

@Injectable({
  providedIn: 'root'
})
export class WeatherService {

  // API response variables
  locationDetails?: LocationDetails;
  weatherDetails?: WeatherDetails;

  // UI Models (FIXED)
  temperatureData: TemperatureData = new TemperatureData();
  todayData: TodayData[] = [];
  weekData: WeekData[] = [];
  todaysHighlight: TodaysHighlight = new TodaysHighlight();

  // API params
  cityName: string = 'Mumbai';
  language: string = 'en-US';
  date: string = '20200622';
  units: string = 'm';

  currentTime: Date = new Date();

  // UI state
  today: boolean = false;
  week: boolean = true;

  celsius: boolean = true;
  fahrenheit: boolean = false;

  constructor(private httpClient: HttpClient) {
    this.getData();
  }

  // ---------------- IMAGE LOGIC ----------------
  getSummaryImage(condition: string): string {
    if (!condition) {
      return 'https://cdn-icons-png.flaticon.com/512/869/869869.png'; // sun
    }

    condition = condition.toLowerCase();

    if (condition.includes('cloud')) {
      return 'https://cdn-icons-png.flaticon.com/512/414/414825.png'; // cloud
    }

    if (condition.includes('rain')) {
      return 'https://cdn-icons-png.flaticon.com/512/1163/1163624.png'; // rain
    }

    if (condition.includes('wind')) {
      return 'https://cdn-icons-png.flaticon.com/512/959/959711.png'; // wind
    }

    if (condition.includes('clear')) {
      return 'https://cdn-icons-png.flaticon.com/512/869/869869.png'; // sun
    }

    return 'https://cdn-icons-png.flaticon.com/512/869/869869.png';
  }

  // ---------------- LEFT DATA ----------------
  fillTemperatureDataModel() {
    if (!this.weatherDetails || !this.locationDetails) return;

    this.currentTime = new Date();

    const obs = this.weatherDetails?.['v3-wx-observations-current'];

    this.temperatureData.day = obs?.dayOfWeek;
    this.temperatureData.time =
      `${String(this.currentTime.getHours()).padStart(2, '0')}:${String(this.currentTime.getMinutes()).padStart(2, '0')}`;

    this.temperatureData.temperature = obs?.temperature;
    this.temperatureData.location =
      `${this.locationDetails?.location?.city?.[0]}, ${this.locationDetails?.location?.country?.[0]}`;

    this.temperatureData.rainPercent = obs?.precip24Hour;
    this.temperatureData.summaryPhrase = obs?.wxPhraseShort;
    this.temperatureData.summaryImage = this.getSummaryImage(this.temperatureData.summaryPhrase);
  }

  // ---------------- WEEK DATA ----------------
  fillWeekData() {
    if (!this.weatherDetails) return;

    const forecast = this.weatherDetails?.['v3-wx-forecast-daily-15day'];

    this.weekData = [];

    for (let i = 0; i < 7; i++) {
      const data = new WeekData();

      data.day = forecast?.dayOfWeek?.[i]?.slice(0, 3);
      data.tempMax = forecast?.calendarDayTemperatureMax?.[i];
      data.tempMin = forecast?.calendarDayTemperatureMin?.[i];
      data.summaryImage = this.getSummaryImage(forecast?.narrative?.[i]);

      this.weekData.push(data);
    }
  }

  // ---------------- TODAY DATA ----------------
  fillTodayData() {
    if (!this.weatherDetails) return;

    const hourly = this.weatherDetails?.['v3-wx-forecast-hourly-10day'];

    this.todayData = [];

    for (let i = 0; i < 7; i++) {
      const data = new TodayData();

      data.time = hourly?.validTimeLocal?.[i]?.slice(11, 16);
      data.temperature = hourly?.temperature?.[i];
      data.summaryImage = this.getSummaryImage(hourly?.wxPhraseShort?.[i]);

      this.todayData.push(data);
    }
  }

  getTimeFromString(localTime: string) {
    return localTime?.slice(11, 16);
  }

  // ---------------- HIGHLIGHTS ----------------
  fillTodaysHighlight() {
    if (!this.weatherDetails) return;

    const obs = this.weatherDetails?.['v3-wx-observations-current'];
    const air = this.weatherDetails?.['v3-wx-globalAirQuality'];

    this.todaysHighlight.airQuality = air?.globalairquality?.airQualityIndex;
    this.todaysHighlight.humidity = obs?.relativeHumidity;
    this.todaysHighlight.sunrise = this.getTimeFromString(obs?.sunriseTimeLocal);
    this.todaysHighlight.sunset = this.getTimeFromString(obs?.sunsetTimeLocal);
    this.todaysHighlight.uvIndex = obs?.uvIndex;
    this.todaysHighlight.visibility = obs?.visibility;
    this.todaysHighlight.windStatus = obs?.windSpeed;
  }

  // ---------------- PREPARE DATA ----------------
  prepareData(): void {
    this.fillTemperatureDataModel();
    this.fillWeekData();
    this.fillTodayData();
    this.fillTodaysHighlight();

    console.log(this.weatherDetails);
  }

  // ---------------- UNIT CONVERSION ----------------
  celsiusToFahrenheit(celsius: number): number {
    return +((celsius * 1.8) + 32).toFixed(2);
  }

  fahrenheitToCelsius(fahrenheit: number): number {
    return +((fahrenheit - 32) * 0.555).toFixed(2);
  }

  // ---------------- MAIN FUNCTION ----------------
  getData() {
    // Step 1: Get latitude & longitude from city name
    this.httpClient.get<any>(
      `https://geocoding-api.open-meteo.com/v1/search?name=${this.cityName}`
    ).subscribe({
      next: (geoRes) => {
        if (!geoRes.results || geoRes.results.length === 0) {
          alert("City not found");
          return;
        }

        const lat = geoRes.results[0].latitude;
        const lon = geoRes.results[0].longitude;
        const city = geoRes.results[0].name;

        // Step 2: Get weather using lat/lon
        this.httpClient.get<any>(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
        ).subscribe({
          next: (res) => {
            console.log("Weather:", res);

            // LEFT SIDE DATA
            this.temperatureData.temperature = res.current_weather.temperature;
            this.temperatureData.location = city;
            this.temperatureData.day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
            this.temperatureData.time = new Date().toLocaleTimeString();
            this.temperatureData.summaryPhrase = "Current Weather";
            this.temperatureData.summaryImage = this.getSummaryImage("Sun");
            this.temperatureData.rainPercent = 0;

            // HIGHLIGHTS
            this.todaysHighlight.windStatus = res.current_weather.windspeed;
            this.todaysHighlight.humidity = 50; // placeholder
            this.todaysHighlight.visibility = 10; // placeholder
            this.todaysHighlight.airQuality = 50; // placeholder
            this.todaysHighlight.uvIndex = 5; // placeholder
            this.todaysHighlight.sunrise = "06:00";
            this.todaysHighlight.sunset = "18:00";

            // TODAY DATA (dummy for UI)
            this.todayData = [];
            for (let i = 0; i < 6; i++) {
              this.todayData.push({
                time: `${i + 1} PM`,
                temperature: res.current_weather.temperature + i,
                summaryImage: this.getSummaryImage("Sun")
              });
            }

            // WEEK DATA (dummy)
            this.weekData = [];
            const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            for (let i = 0; i < 7; i++) {
              this.weekData.push({
                day: days[i],
                tempMax: res.current_weather.temperature + i,
                tempMin: res.current_weather.temperature - i,
                summaryImage: this.getSummaryImage("Sun")
              });
            }
          },
          error: (err) => {
            console.error("Weather API Error:", err);
          }
        });
      },
      error: (err) => {
        console.error("Geo API Error:", err);
      }
    });
  }
  getCitySuggestions(query: string) {
    return this.httpClient.get<any>(
      `https://geocoding-api.open-meteo.com/v1/search?name=${query}`
    );
  }
}