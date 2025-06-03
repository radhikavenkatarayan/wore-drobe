import React, { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FeedbackFormProps {
  onClose: () => void;
}

export default function FeedbackForm({ onClose }: FeedbackFormProps) {
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("");
  const [rating, setRating] = useState("");
  const [feedback, setFeedback] = useState("");
  const [browserInfo, setBrowserInfo] = useState("");
  const { toast } = useToast();

  // Collect browser info automatically
  useEffect(() => {
    const info = {
      userAgent: navigator.userAgent,
      screen: `${screen.width}x${screen.height}`,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      language: navigator.language,
      platform: navigator.platform
    };
    setBrowserInfo(JSON.stringify(info, null, 2));
  }, []);

  const submitFeedback = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest('POST', '/api/feedback', data);
    },
    onSuccess: () => {
      toast({
        title: "Thank you for your feedback!",
        description: "Your feedback has been submitted successfully.",
      });
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Submission failed",
        description: "Please try again or contact support.",
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!feedback.trim()) {
      toast({
        title: "Feedback required",
        description: "Please provide some feedback before submitting.",
        variant: "destructive",
      });
      return;
    }

    submitFeedback.mutate({
      email: email || 'anonymous',
      category,
      rating: parseInt(rating) || null,
      feedback,
      browserInfo,
      timestamp: new Date().toISOString(),
      page: window.location.pathname
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-xl">Share Your Feedback</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Help us improve Wore-drobe for everyone
              </p>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email (optional) */}
            <div className="space-y-2">
              <Label htmlFor="email">Email (optional)</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Leave blank to submit anonymously
              </p>
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label htmlFor="category">Feedback Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="What is this about?" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ui-ux">User Interface & Experience</SelectItem>
                  <SelectItem value="features">Features & Functionality</SelectItem>
                  <SelectItem value="performance">Performance & Speed</SelectItem>
                  <SelectItem value="mobile">Mobile Experience</SelectItem>
                  <SelectItem value="data">Data & Analytics</SelectItem>
                  <SelectItem value="bug">Bug Report</SelectItem>
                  <SelectItem value="suggestion">Feature Suggestion</SelectItem>
                  <SelectItem value="general">General Feedback</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Rating */}
            <div className="space-y-2">
              <Label>Overall Experience</Label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((num) => (
                  <Button
                    key={num}
                    type="button"
                    variant={rating === num.toString() ? "default" : "outline"}
                    size="sm"
                    onClick={() => setRating(num.toString())}
                    className="w-12 h-10"
                  >
                    {num}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                1 = Poor, 5 = Excellent
              </p>
            </div>

            {/* Feedback */}
            <div className="space-y-2">
              <Label htmlFor="feedback">Your Feedback *</Label>
              <Textarea
                id="feedback"
                placeholder="Tell us what you think about Wore-drobe. What works well? What could be improved? Any bugs or issues?"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                rows={4}
                required
              />
            </div>

            {/* Current page info */}
            <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
              <strong>Current page:</strong> {window.location.pathname}
            </div>

            {/* Submit button */}
            <div className="flex gap-2 pt-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={submitFeedback.isPending}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                {submitFeedback.isPending ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Submitting...
                  </div>
                ) : (
                  "Submit Feedback"
                )}
              </Button>
            </div>
          </form>

          {/* Quick feedback badges */}
          <div className="border-t pt-4">
            <p className="text-sm font-medium mb-2">Quick feedback:</p>
            <div className="flex flex-wrap gap-2">
              {[
                "Love the design! 💙",
                "Easy to use",
                "Great analytics",
                "Mobile friendly",
                "Missing features",
                "Found a bug",
                "Confusing UX"
              ].map((quick) => (
                <Badge
                  key={quick}
                  variant="outline"
                  className="cursor-pointer hover:bg-blue-50"
                  onClick={() => setFeedback(prev => prev ? `${prev}\n\n${quick}` : quick)}
                >
                  {quick}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}