import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Line, Bar } from "recharts";
import {
  LineChart,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor?: string;
    borderColor?: string;
    borderWidth?: number;
    fill?: boolean;
    tension?: number;
  }[];
}

interface ChartOptions {
  scales?: {
    y?: {
      beginAtZero?: boolean;
      title?: {
        display?: boolean;
        text?: string;
      };
    };
  };
}

interface ChartCardProps {
  title: string;
  type: "line" | "bar";
  data: ChartData;
  options?: ChartOptions;
  isLoading?: boolean;
}

export default function ChartCard({ title, type, data, options, isLoading = false }: ChartCardProps) {
  // Transform the data structure to work with Recharts
  const transformedData = data.labels.map((label, index) => {
    const dataPoint: any = { name: label };
    data.datasets.forEach(dataset => {
      dataPoint[dataset.label] = dataset.data[index];
    });
    return dataPoint;
  });
  
  // Generate colors for datasets
  const colors = [
    "#3b82f6", // blue-500
    "#10b981", // green-500
    "#8b5cf6", // violet-500
    "#f59e0b", // amber-500
    "#ef4444"  // red-500
  ];
  
  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="text-lg font-medium text-gray-800 mb-4">{title}</h3>
        <div className="h-80 relative">
          {isLoading ? (
            <Skeleton className="h-full w-full" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {type === "line" ? (
                <LineChart data={transformedData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis 
                    domain={[0, 'auto']} 
                    label={{ 
                      value: options?.scales?.y?.title?.text, 
                      angle: -90, 
                      position: 'insideLeft' 
                    }} 
                  />
                  <Tooltip />
                  <Legend />
                  {data.datasets.map((dataset, index) => (
                    <Line
                      key={dataset.label}
                      type="monotone"
                      dataKey={dataset.label}
                      stroke={dataset.borderColor || colors[index % colors.length]}
                      activeDot={{ r: 8 }}
                      strokeWidth={2}
                    />
                  ))}
                </LineChart>
              ) : (
                <BarChart data={transformedData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis 
                    domain={[0, 'auto']} 
                    label={{ 
                      value: options?.scales?.y?.title?.text, 
                      angle: -90, 
                      position: 'insideLeft' 
                    }} 
                  />
                  <Tooltip />
                  <Legend />
                  {data.datasets.map((dataset, index) => (
                    <Bar
                      key={dataset.label}
                      dataKey={dataset.label}
                      fill={dataset.backgroundColor || colors[index % colors.length]}
                    />
                  ))}
                </BarChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
