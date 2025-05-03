import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface StatCardProps {
  title: string;
  value: string;
  change: string;
  icon: React.ReactNode;
  iconBgColor: string;
  isLoading?: boolean;
}

export default function StatCard({ title, value, change, icon, iconBgColor, isLoading = false }: StatCardProps) {
  // Determine if change is positive, negative, or neutral
  const isPositive = change.includes("+");
  const isNegative = change.includes("-");
  const changeTextColor = isPositive 
    ? "text-green-600" 
    : isNegative ? "text-red-600" : "text-gray-600";
  
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-6">
        {isLoading ? (
          <>
            <div className="flex items-center">
              <Skeleton className={`h-12 w-12 rounded-md ${iconBgColor}`} />
              <div className="ml-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16 mt-1" />
              </div>
            </div>
            <Skeleton className="h-4 w-32 mt-4" />
          </>
        ) : (
          <>
            <div className="flex items-center">
              <div className={`${iconBgColor} rounded-md p-3`}>
                {icon}
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">{title}</p>
                <p className="text-2xl font-semibold text-gray-800 mt-1">{value}</p>
              </div>
            </div>
            <div className="mt-4">
              <span className={`text-sm font-medium ${changeTextColor}`}>{change}</span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
