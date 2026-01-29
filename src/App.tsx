import { useState } from "react"

type GeoResult = {
    name: string
    latitude: number
    longitude: number
    country: string
}

type WeatherData = {
    date?: Date
    tempMin: number
    tempMax: number
    precipitation: number
    averageTemp: number
}

export default function App() {
    const [search, setSearch] = useState<string>("")
    const [location, setLocation] = useState<GeoResult | null>(null)
    const [today, setToday] = useState<WeatherData | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [yearsBack, setYearsBack] = useState<string>("")
    const [history, setHistory] = useState<WeatherData[] | null>(null)
    const [historyTemp, setHistoryTemp] = useState<number>(0)

    async function searchCity(e: React.FormEvent) {
        e.preventDefault()

        setError(null)
        setLoading(true)
        setToday(null)
        setLocation(null)

        try {
            const res = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?name=${search}&count=1`
            )
            const data = await res.json()

            if (!data.results || data.results.length === 0) {
                setError("Geen stad gevonden")
                setLoading(false)
                return
            }

            const city = data.results[0]
            const geo: GeoResult = {
                name: city.name,
                latitude: city.latitude,
                longitude: city.longitude,
                country: city.country,
            }

            setLocation(geo)
            await fetchWeather(geo)
        } catch {
            setError("Fout bij ophalen stad")
        }
        setLoading(false)
    }

    async function fetchWeather(geo: GeoResult) {
        const { latitude, longitude } = geo
        try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,temperature_2m_mean&timezone=auto&forecast_days=1`
            const res = await fetch(url)
            const data = await res.json()

            console.log(data)
            const todayWeather: WeatherData = {
                tempMin: data.daily.temperature_2m_min,
                tempMax: data.daily.temperature_2m_max,
                precipitation: data.daily.precipitation_sum,
                averageTemp: data.daily.temperature_2m_mean,
            }

            setToday(todayWeather)
        } catch {
            setError("Kon weerdata niet ophalen")
        }
    }

    async function fetchWeatherHistory(e: React.FormEvent) {

        e.preventDefault()

        const {latitude, longitude} = location
        const currentDate: Date = new Date()
        const currentMonth: number = currentDate.getMonth()
        const currentDay: number = currentDate.getDate()
        const currentYear: number = currentDate.getFullYear()
        const searchDate = new Date(currentDate.getTime())
        searchDate.setFullYear(currentYear-yearsBack)

        try {
            const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${latitude}&longitude=${longitude}&start_date=${searchDate.toISOString().split('T')[0]}&end_date=${currentDate.toISOString().split('T')[0]}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,temperature_2m_mean`
            const res = await fetch(url)
            const data = await res.json()

            const matches: WeatherData[] = []
            let temp: number = 0

            for (let i = 0; i < data.daily.time.length - 1; i++) {
                const loopedDate = new Date(data.daily.time[i])
                if (loopedDate.getMonth() === currentMonth && loopedDate.getDate() === currentDay) {
                    temp += data.daily.temperature_2m_mean[i]
                    matches.push(
                        {
                            date: data.daily.time[i],
                            tempMin: data.daily.temperature_2m_min[i],
                            tempMax: data.daily.temperature_2m_max[i],
                            precipitation: data.daily.precipitation_sum[i],
                            averageTemp: data.daily.temperature_2m_mean[i],
                        }
                    )
                }
            }
            setHistory(matches)
            setHistoryTemp(Math.floor(temp/matches.length * 10) / 10)
        } catch{
            setError("Kon historische weerdata niet ophalen")
        }
    }

    return (
        <div className="min-h-screen min-w-screen bg-slate-100 flex flex-col items-center p-6">
            <div className="bg-white rounded-xl shadow-md p-6 w-full max-w-md">
                <h1 className="text-xl font-semibold mb-4">🌦️ Weer vandaag en door de jaren heen</h1>

                <form onSubmit={searchCity} className="flex gap-2 mb-4">
                    <input className="border rounded px-3 py-2 flex-1"
                            type={"text"}
                            placeholder="Voer een stad in..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}/>
                    <input type={"submit"} value={"Zoek"} className="px-4 py-2 rounded hover:text-blue-600 border"/>
                </form>

                {loading && <p className="text-sm text-gray-500">Laden...</p>}
                {error && <p className="text-sm text-red-500">{error}</p>}

                {location && today && (
                    <div className="mt-4 p-4 bg-slate-100 rounded">
                        <h2 className="text-lg font-medium mb-2">
                            {location.name}, {location.country}
                        </h2>
                        <p>
                            🌡️ Max: {today.tempMax}°C — Min: {today.tempMin}°C
                        </p>
                        <p>🌤️ Gem. Temp: {today.averageTemp}°C</p>
                        <p>🌧️ Neerslag: {today.precipitation} mm</p>
                    </div>
                )}

                {location && today && (
                    <form onSubmit={fetchWeatherHistory} className="flex gap-2 my-4">
                        <input className="border rounded px-3 py-2 flex-1"
                               type={"number"}
                               min={1}
                               max={20}
                               step={1}
                               placeholder="Hoe ver wilt u terug gaan? (Max 20 jaar.)"
                               value={yearsBack}
                               onChange={(e) => setYearsBack(e.target.value)}
                        />
                        <input type={"submit"} value={"Zoek"} className="px-4 py-2 rounded hover:text-blue-600 border"/>
                    </form>
                )
                }

                {location && history && (
                    <div className="my-4 p-4 bg-slate-100 rounded">
                        <p>De gemiddelde temperatuur over de laatste {history.length} jaar is {historyTemp}</p>
                        {historyTemp > today?.averageTemp ? (
                        <p>De gemiddelde temperatuur is {historyTemp - today?.averageTemp} lager dan in de laatste {history.length} jaar.</p>
                    ) : (
                            <p>De gemiddelde temperatuur is {today?.averageTemp - historyTemp} hoger dan in de laatste {history.length} jaar.</p>
                    )}
                    </div>
                )}

                {location && history && (
                    <table className={"w-full bg-slate-100 rounded text-center overflow-hidden"}>
                        <thead className={"bg-slate-200"}>
                            <tr>
                                <th className={"px-3 py-2"}>📅 Datum</th>
                                <th className={"px-3 py-2"}>🌡️ Max</th>
                                <th className={"px-3 py-2"}>❄️ Min</th>
                                <th className={"px-3 py-2"}>🌧️ Neerslag</th>
                                <th className={"px-3 py-2"}>🌤️ Gem. Temp</th>
                            </tr>
                        </thead>
                        <tbody>
                        {history.map((history, index) => (
                            <tr key={index}>
                                <td className={"px-3 py-2"}>{history.date}</td>
                                <td className={"px-3 py-2"}>{history.tempMax}°C</td>
                                <td className={"px-3 py-2"}>{history.tempMin}°C</td>
                                <td className={"px-3 py-2"}>{history.precipitation} mm</td>
                                <td className={"px-3 py-2"}>{history.averageTemp}°C</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                )}

            </div>
        </div>
    )
}
