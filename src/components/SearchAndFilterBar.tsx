'use client';

import React from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { StudentFilters, SortOption } from '@/types/student';

interface SearchAndFilterBarProps {
  filters: StudentFilters;
  onFiltersChange: (filters: StudentFilters) => void;
  sortOption: SortOption;
  onSortChange: (sort: SortOption) => void;
  courses?: Array<{ id: string; title: string }>;
}

export const SearchAndFilterBar: React.FC<SearchAndFilterBarProps> = ({
  filters,
  onFiltersChange,
  sortOption,
  onSortChange,
  courses = [],
}) => {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, or mobile..."
              value={filters.searchQuery}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  searchQuery: e.target.value,
                })
              }
              className="pl-9"
            />
          </div>

          <div className="md:col-span-2">
            <Select
              value={filters.profileStatus}
              onValueChange={(value) =>
                onFiltersChange({
                  ...filters,
                  profileStatus: (value || 'all') as StudentFilters['profileStatus'],
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Profile Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Students</SelectItem>
                <SelectItem value="complete">Complete</SelectItem>
                <SelectItem value="incomplete">Incomplete</SelectItem>
                <SelectItem value="not-started">Not Started</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              value={filters.subscriptionPeriod || '__all__'}
              onValueChange={(value) =>
                onFiltersChange({
                  ...filters,
                  subscriptionPeriod: value === '__all__' || !value ? '' : value,
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Subscription" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Periods</SelectItem>
                <SelectItem value="1 Month">1 Month</SelectItem>
                <SelectItem value="3 Months">3 Months</SelectItem>
                <SelectItem value="6 Months">6 Months</SelectItem>
                <SelectItem value="1 Year">1 Year</SelectItem>
                <SelectItem value="2 Years">2 Years</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              value={filters.assignedCourse || '__all__'}
              onValueChange={(value) =>
                onFiltersChange({
                  ...filters,
                  assignedCourse: value === '__all__' || !value ? '' : value,
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Assigned Course" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Courses</SelectItem>
                {courses.map((course) => (
                  <SelectItem key={course.id} value={course.id}>
                    {course.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              value={sortOption}
              onValueChange={(value) => onSortChange((value || 'name-asc') as SortOption)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sort By" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                <SelectItem value="joined-newest">Newest Joined</SelectItem>
                <SelectItem value="joined-oldest">Oldest Joined</SelectItem>
                <SelectItem value="exam-upcoming">Upcoming Exam</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default SearchAndFilterBar;
