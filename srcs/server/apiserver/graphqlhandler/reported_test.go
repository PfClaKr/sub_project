package graphqlhandler

import (
	"testing"

	"local.com/dynamo"

	"github.com/aws/aws-sdk-go/aws"
	"github.com/aws/aws-sdk-go/service/dynamodb"
	"github.com/aws/aws-sdk-go/service/dynamodb/dynamodbiface"
)

// reportsDB holds the report ids that exist.
type reportsDB struct {
	dynamodbiface.DynamoDBAPI
	ids map[string]bool
}

func (f *reportsDB) BatchGetItem(in *dynamodb.BatchGetItemInput) (*dynamodb.BatchGetItemOutput, error) {
	var found []map[string]*dynamodb.AttributeValue
	for _, k := range in.RequestItems[dynamo.TableReports].Keys {
		if id := *k["ReportId"].S; f.ids[id] {
			found = append(found, dynamo.Item{"ReportId": {S: aws.String(id)}})
		}
	}
	return &dynamodb.BatchGetItemOutput{Responses: map[string][]map[string]*dynamodb.AttributeValue{dynamo.TableReports: found}}, nil
}

func TestReportedBy(t *testing.T) {
	old := svc
	defer func() { svc = old }()
	svc = &reportsDB{ids: map[string]bool{reportId(ReportComment, "p1#c1", "u1"): true}}

	got, err := reportedBy("u1", ReportComment, []string{"p1#c1", "p1#c2"})
	if err != nil {
		t.Fatal(err)
	}
	if !got["p1#c1"] || got["p1#c2"] {
		t.Errorf("reportedBy = %v, want only p1#c1", got)
	}
	// Someone else's report does not count, and visitors read nothing.
	if got, _ := reportedBy("u2", ReportComment, []string{"p1#c1"}); got["p1#c1"] {
		t.Error("another member's report counted")
	}
	if got, err := reportedBy("", ReportComment, []string{"p1#c1"}); err != nil || len(got) != 0 {
		t.Errorf("visitor: %v %v", got, err)
	}
}
