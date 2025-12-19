export interface SampleDataset {
  name: string;
  description: string;
  icon: 'coffee' | 'gamepad' | 'map';
  content: string;
}

export const sampleDatasets: SampleDataset[] = [
  {
    name: 'monthly_coffee_shop_sales.csv',
    description: 'Track monthly sales, expenses, and profit for a local coffee shop.',
    icon: 'coffee',
    content: `Month,Revenue,Expenses,Profit
January,50000,30000,20000
February,55000,32000,23000
March,62000,35000,27000
April,58000,34000,24000
May,65000,38000,27000
June,70000,40000,30000
July,75000,42000,33000
August,72000,41000,31000
September,68000,39000,29000
October,65000,37000,28000
November,80000,45000,35000
December,95000,50000,45000`
  },
  {
    name: 'video_game_sales.csv',
    description: 'Analyze global video game sales across different platforms and genres.',
    icon: 'gamepad',
    content: `Rank,Name,Platform,Year,Genre,Publisher,NA_Sales,EU_Sales,JP_Sales,Other_Sales,Global_Sales
1,Wii Sports,Wii,2006,Sports,Nintendo,41.49,29.02,3.77,8.46,82.74
2,Super Mario Bros.,NES,1985,Platform,Nintendo,29.08,3.58,6.81,0.77,40.24
3,Mario Kart Wii,Wii,2008,Racing,Nintendo,15.85,12.88,3.79,3.31,35.82
4,Wii Sports Resort,Wii,2009,Sports,Nintendo,15.75,11.01,3.28,2.96,33
5,Pokemon Red/Pokemon Blue,GB,1996,Role-Playing,Nintendo,11.27,8.89,10.22,1,31.37
10,Duck Hunt,NES,1984,Shooter,Nintendo,26.93,0.63,0.28,0.47,28.31
20,Grand Theft Auto V,PS3,2013,Action,Take-Two Interactive,7.01,9.27,0.97,4.14,21.4
50,Call of Duty: Modern Warfare 3,X360,2011,Shooter,Activision,9.03,4.28,0.13,1.32,14.76
100,The Legend of Zelda: Ocarina of Time,N64,1998,Action,Nintendo,4.1,2.23,1.45,0.16,7.6`
  },
  {
    name: 'us_population_by_state_2023.csv',
    description: 'Visualize the 2023 population distribution across various US states.',
    icon: 'map',
    content: `State,Population
California,38965193
Texas,30503301
Florida,22610726
New York,19571216
Pennsylvania,12961677
Illinois,12549689
Ohio,11765487
Georgia,11042838
North Carolina,10835491
Michigan,10037261
New Jersey,9271689
Virginia,8715698
Washington,7812880
Arizona,7431344
Massachusetts,7001399`
  }
];